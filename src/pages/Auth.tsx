import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, LogIn, UserPlus, Mail, Lock, User } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

const Auth = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('login');
  const [resetEmail, setResetEmail] = useState('');
  const [showResetForm, setShowResetForm] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [isPasswordReset, setIsPasswordReset] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetPasswordLoading, setResetPasswordLoading] = useState(false);
  
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  // Check for password reset token in URL or sessionStorage
  useEffect(() => {
    const hashFragment = window.location.hash;
    const searchParams = window.location.search;
    const resetMode = sessionStorage.getItem('password_reset_mode');
    const storedHash = sessionStorage.getItem('reset_hash');
    const storedSearch = sessionStorage.getItem('reset_search');
    
    console.log('Auth.tsx: Checking reset mode');
    console.log('Auth.tsx: Hash fragment:', hashFragment);
    console.log('Auth.tsx: Search params:', searchParams);
    console.log('Auth.tsx: Reset mode from sessionStorage:', resetMode);
    console.log('Auth.tsx: Stored hash:', storedHash);
    console.log('Auth.tsx: Stored search:', storedSearch);
    console.log('Auth.tsx: Current URL:', window.location.href);
    
    // Check if we have reset tokens in current URL or stored
    const hasResetToken = hashFragment.includes('type=recovery') || 
                         hashFragment.includes('access_token') ||
                         resetMode === 'true' ||
                         (storedHash && storedHash.includes('type=recovery'));
    
    if (hasResetToken) {
      console.log('Auth.tsx: Password reset detected, showing reset form');
      setIsPasswordReset(true);
      setActiveTab('login');
      
      // Try to use the stored session with Supabase to validate the reset
      if (hashFragment.includes('access_token') || (storedHash && storedHash.includes('access_token'))) {
        console.log('Auth.tsx: Access token detected, attempting to set session');
        // The user should already be authenticated via the URL hash
        // Supabase should automatically handle this
      }
      
      // Clear stored data to prevent reprocessing
      if (hashFragment) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      sessionStorage.removeItem('password_reset_mode');
      sessionStorage.removeItem('reset_hash');
      sessionStorage.removeItem('reset_search');
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Set a timeout for the login request to prevent indefinite hanging
      const loginPromise = supabase.auth.signInWithPassword({
        email,
        password,
      });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Login request timed out. Please try again.')), 15000)
      );

      const { error } = await Promise.race([loginPromise, timeoutPromise]) as any;

      if (error) {
        if (error.message.includes('Email not confirmed')) {
          setError('Please check your email and click the confirmation link before logging in.');
        } else if (error.message.includes('Invalid login credentials')) {
          setError('Invalid email or password. Please check your credentials and try again.');
        } else if (error.message.includes('timeout')) {
          setError('Login is taking longer than expected. Please check your connection and try again.');
        } else {
          setError(error.message);
        }
        return;
      }

      toast({
        title: "Welcome back!",
        description: "You have been successfully logged in.",
      });

      // Navigate immediately after successful auth, don't wait for additional data loading
      navigate('/');
    } catch (err: any) {
      if (err.message.includes('timeout')) {
        setError('Login is taking longer than expected. Please check your connection and try again.');
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      setLoading(false);
      return;
    }

    try {
      const redirectUrl = `${window.location.origin}/`;
      
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: fullName.trim(),
          }
        }
      });

      if (error) {
        if (error.message.includes('User already registered')) {
          setError('An account with this email already exists. Please try logging in instead.');
        } else if (error.message.includes('Password should be at least')) {
          setError('Password must be at least 6 characters long.');
        } else {
          setError(error.message);
        }
        return;
      }

      toast({
        title: "Account created!",
        description: "Please check your email to confirm your account, then you can log in.",
      });

      // Switch to login tab after successful signup
      setActiveTab('login');
      setPassword('');
      setFullName('');
    } catch (err: any) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetLoading(true);
    setError('');

    try {
      // Use the current origin for the redirect URL to avoid Lovable's auth system
      const redirectUrl = window.location.origin + '/auth';
      
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: redirectUrl,
      });

      if (error) {
        setError(error.message);
        return;
      }

      toast({
        title: "Password reset email sent!",
        description: "Please check your email for instructions to reset your password.",
      });

      setShowResetForm(false);
      setResetEmail('');
    } catch (err: any) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setResetLoading(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetPasswordLoading(true);
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      setResetPasswordLoading(false);
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      setResetPasswordLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setError(error.message);
        return;
      }

      toast({
        title: "Password updated!",
        description: "Your password has been successfully updated. You can now log in with your new password.",
      });

      // Reset state and go back to login form
      setIsPasswordReset(false);
      setNewPassword('');
      setConfirmPassword('');
      setShowResetForm(false);
    } catch (err: any) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setResetPasswordLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-emerald-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6">
          <Link to="/">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>

        <Card className="shadow-lg">
          <CardHeader className="text-center">
            <img src="/lovable-uploads/37113836-2e6c-48e8-ae86-26f6bf34a086.png" alt="BokBok Pickleball" className="h-4 mx-auto mb-2" />
            <p className="text-gray-600">Access your account</p>
          </CardHeader>
          
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">
                  <LogIn className="w-4 h-4 mr-2" />
                  Login
                </TabsTrigger>
                <TabsTrigger value="signup">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Sign Up
                </TabsTrigger>
              </TabsList>

              {error && (
                <Alert variant="destructive" className="mt-4">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <TabsContent value="login">
                {isPasswordReset ? (
                  <div className="space-y-4">
                    <div className="text-center mb-4">
                      <h3 className="font-medium text-gray-900">Set new password</h3>
                      <p className="text-sm text-gray-600 mt-1">
                        Please enter your new password below.
                      </p>
                    </div>
                    
                    <form onSubmit={handlePasswordUpdate} className="space-y-4">
                      <div>
                        <Label htmlFor="new-password">New Password</Label>
                        <div className="relative mt-1">
                          <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                          <Input
                            id="new-password"
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="pl-10"
                            placeholder="Enter new password (min 6 characters)"
                            required
                            disabled={resetPasswordLoading}
                            minLength={6}
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="confirm-password">Confirm Password</Label>
                        <div className="relative mt-1">
                          <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                          <Input
                            id="confirm-password"
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="pl-10"
                            placeholder="Confirm your new password"
                            required
                            disabled={resetPasswordLoading}
                            minLength={6}
                          />
                        </div>
                      </div>
                      
                      <Button
                        type="submit"
                        className="w-full bg-green-600 hover:bg-green-700"
                        disabled={resetPasswordLoading}
                      >
                        {resetPasswordLoading ? 'Updating password...' : 'Update Password'}
                      </Button>
                    </form>
                  </div>
                ) : !showResetForm ? (
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <Label htmlFor="login-email">Email</Label>
                      <div className="relative mt-1">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="login-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="pl-10"
                          placeholder="Enter your email"
                          required
                          disabled={loading}
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="login-password">Password</Label>
                      <div className="relative mt-1">
                        <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="login-password"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="pl-10"
                          placeholder="Enter your password"
                          required
                          disabled={loading}
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-green-600 hover:bg-green-700"
                      disabled={loading}
                    >
                      {loading ? 'Logging in...' : 'Login'}
                    </Button>

                    <div className="text-center mt-4">
                      <button
                        type="button"
                        onClick={() => setShowResetForm(true)}
                        className="text-sm text-blue-600 hover:text-blue-800 underline"
                        disabled={loading}
                      >
                        Forgot your password?
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div className="text-center mb-4">
                      <h3 className="font-medium text-gray-900">Reset your password</h3>
                      <p className="text-sm text-gray-600 mt-1">
                        Enter your email address and we'll send you a link to reset your password.
                      </p>
                    </div>
                    
                    <form onSubmit={handlePasswordReset} className="space-y-4">
                      <div>
                        <Label htmlFor="reset-email">Email</Label>
                        <div className="relative mt-1">
                          <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                          <Input
                            id="reset-email"
                            type="email"
                            value={resetEmail}
                            onChange={(e) => setResetEmail(e.target.value)}
                            className="pl-10"
                            placeholder="Enter your email"
                            required
                            disabled={resetLoading}
                          />
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          type="submit"
                          className="flex-1 bg-blue-600 hover:bg-blue-700"
                          disabled={resetLoading}
                        >
                          {resetLoading ? 'Sending...' : 'Send Reset Email'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setShowResetForm(false);
                            setResetEmail('');
                            setError('');
                          }}
                          disabled={resetLoading}
                        >
                          Back
                        </Button>
                      </div>
                    </form>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div>
                    <Label htmlFor="signup-name">Full Name</Label>
                    <div className="relative mt-1">
                      <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="signup-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="pl-10"
                        placeholder="Enter your full name"
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="signup-email">Email</Label>
                    <div className="relative mt-1">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="signup-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10"
                        placeholder="Enter your email"
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="signup-password">Password</Label>
                    <div className="relative mt-1">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="signup-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10"
                        placeholder="Create a password (min 6 characters)"
                        required
                        disabled={loading}
                        minLength={6}
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700"
                    disabled={loading}
                  >
                    {loading ? 'Creating account...' : 'Create Account'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Auth;