import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { Plus, Mail, Trash2, Edit } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface NotificationEmail {
  id: string;
  email: string;
  name: string | null;
  active: boolean;
  created_at: string;
}

const NotificationEmailsTable = () => {
  const [emails, setEmails] = useState<NotificationEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingEmail, setEditingEmail] = useState<NotificationEmail | null>(null);
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    active: true
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchEmails();
  }, []);

  const fetchEmails = async () => {
    try {
      const { data, error } = await supabase
        .from('notification_emails')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEmails(data || []);
    } catch (error) {
      console.error('Error fetching notification emails:', error);
      toast({
        title: "Error",
        description: "Failed to fetch notification emails",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ email: '', name: '', active: true });
    setEditingEmail(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingEmail) {
        // Update existing email
        const { error } = await supabase
          .from('notification_emails')
          .update({
            email: formData.email,
            name: formData.name || null,
            active: formData.active
          })
          .eq('id', editingEmail.id);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Notification email updated successfully",
        });
      } else {
        // Add new email
        const { error } = await supabase
          .from('notification_emails')
          .insert([{
            email: formData.email,
            name: formData.name || null,
            active: formData.active
          }]);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Notification email added successfully",
        });
      }

      fetchEmails();
      setIsAddDialogOpen(false);
      resetForm();
    } catch (error: any) {
      console.error('Error saving notification email:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save notification email",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this notification email?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('notification_emails')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Notification email deleted successfully",
      });
      
      fetchEmails();
    } catch (error: any) {
      console.error('Error deleting notification email:', error);
      toast({
        title: "Error",
        description: "Failed to delete notification email",
        variant: "destructive",
      });
    }
  };

  const handleToggleActive = async (id: string, active: boolean) => {
    try {
      const { error } = await supabase
        .from('notification_emails')
        .update({ active })
        .eq('id', id);

      if (error) throw error;

      fetchEmails();
      toast({
        title: "Success",
        description: `Notification email ${active ? 'activated' : 'deactivated'}`,
      });
    } catch (error: any) {
      console.error('Error updating notification email:', error);
      toast({
        title: "Error",
        description: "Failed to update notification email",
        variant: "destructive",
      });
    }
  };

  const openEditDialog = (email: NotificationEmail) => {
    setEditingEmail(email);
    setFormData({
      email: email.email,
      name: email.name || '',
      active: email.active
    });
    setIsAddDialogOpen(true);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">Loading notification emails...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Notification Emails
            </CardTitle>
            <p className="text-sm text-gray-600 mt-1">
              Manage email addresses that receive notifications for new bookings requiring verification
            </p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
            setIsAddDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add Email
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingEmail ? 'Edit' : 'Add'} Notification Email
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    placeholder="admin@example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="name">Name (Optional)</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Admin Name"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="active"
                    checked={formData.active}
                    onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
                  />
                  <Label htmlFor="active">Active</Label>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAddDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">
                    {editingEmail ? 'Update' : 'Add'} Email
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {emails.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Mail className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No notification emails configured</p>
            <p className="text-sm">Add email addresses to receive booking notifications</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Added</TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {emails.map((email) => (
                <TableRow key={email.id}>
                  <TableCell className="font-medium">{email.email}</TableCell>
                  <TableCell>{email.name || '-'}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={email.active}
                        onCheckedChange={(checked) => handleToggleActive(email.id, checked)}
                      />
                      <Badge variant={email.active ? 'default' : 'secondary'}>
                        {email.active ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    {new Date(email.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEditDialog(email)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(email.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default NotificationEmailsTable;