# GitHub Integration Guide for BokBok Booking System

## Overview
This guide provides step-by-step instructions to connect the BokBok Pickleball Booking System project to GitHub, ensuring proper security practices and project setup.

## Current Project Status
- ✅ Complete React TypeScript application with Supabase backend
- ✅ Stripe payment integration (test mode)
- ✅ Edge Functions for payment processing
- ✅ Dual payment system (Stripe + pay-at-venue)
- ❌ Not connected to version control (Git/GitHub)

## Prerequisites
- GitHub account
- Git installed locally
- GitHub CLI (optional but recommended)

## Step-by-Step Integration

### 1. Secure Environment Variables

**Current `.env` file contains sensitive data that must NOT be committed to GitHub.**

#### a. Update `.gitignore`
Ensure the following entries are in `.gitignore`:
```
# Environment variables
.env
.env.local
.env.production
.env.development
.env.test

# Sensitive configuration
*.key
*.pem
```

#### b. Create `.env.example`
Create a template file for other developers:
```env
# Supabase Configuration
VITE_SUPABASE_PROJECT_ID=your_project_id_here
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key_here
VITE_SUPABASE_URL=https://your_project.supabase.co

# Stripe Configuration (Test Mode)
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
```

### 2. Initialize Git Repository

```bash
# Initialize git repository
git init

# Configure git user (if not already done)
git config user.name "Your Name"
git config user.email "your.email@example.com"

# Add all files except those in .gitignore
git add .

# Create initial commit
git commit -m "Initial commit: BokBok Pickleball Booking System

- React TypeScript frontend with Supabase backend
- Stripe payment integration with PromptPay and Credit Cards
- Dual payment system (premium courts + pay-at-venue)
- Multi-slot booking system with real-time availability
- Admin dashboard and user management
- Edge Functions for payment processing and webhooks"
```

### 3. Create GitHub Repository

#### Option A: Using GitHub CLI (Recommended)
```bash
# Install GitHub CLI if not available
# Ubuntu/Debian: sudo apt install gh
# macOS: brew install gh

# Login to GitHub
gh auth login

# Create repository
gh repo create bokbok-booking-system \
  --private \
  --description "BokBok Pickleball Booking System with Stripe payments and Supabase backend" \
  --clone=false

# Add remote and push
git remote add origin https://github.com/YOUR_USERNAME/bokbok-booking-system.git
git branch -M main
git push -u origin main
```

#### Option B: Using GitHub Web Interface
1. Go to [GitHub.com](https://github.com) and sign in
2. Click "New repository" or use the "+" icon
3. Repository settings:
   - **Name**: `bokbok-booking-system`
   - **Description**: "BokBok Pickleball Booking System with Stripe payments and Supabase backend"
   - **Visibility**: Private (recommended - contains business logic)
   - **Initialize**: Do NOT initialize with README, .gitignore, or license
4. Click "Create repository"
5. Connect local repository:
```bash
git remote add origin https://github.com/YOUR_USERNAME/bokbok-booking-system.git
git branch -M main
git push -u origin main
```

### 4. Repository Configuration

#### a. Update README.md
Create/update the main README with:
- Project description and features
- Setup instructions
- Environment variable configuration
- Development commands
- Deployment information

#### b. Create Additional Documentation
Consider adding:
- `CONTRIBUTING.md` - Development guidelines
- `DEPLOYMENT.md` - Production deployment steps
- `API.md` - Edge Functions documentation

#### c. Repository Settings (via GitHub web interface)
- **Collaborators**: Add team members if needed
- **Branch protection**: Enable for `main` branch (optional)
- **Secrets**: Add production environment variables (if using GitHub Actions)

### 5. Verification Steps

```bash
# Verify remote connection
git remote -v

# Check repository status
git status

# Verify latest commit
git log --oneline -5

# Test push/pull functionality
git pull origin main
```

## Security Checklist

- [ ] `.env` file is in `.gitignore`
- [ ] No sensitive keys committed to repository  
- [ ] `.env.example` created with placeholder values
- [ ] Repository set to private visibility
- [ ] Supabase service role key NOT in any committed files
- [ ] Stripe secret keys NOT in any committed files

## Post-Integration Recommendations

### 1. Development Workflow
```bash
# Create feature branches
git checkout -b feature/new-feature-name

# Regular commits with descriptive messages
git add .
git commit -m "Add: specific feature description"

# Push feature branch
git push origin feature/new-feature-name

# Create pull request via GitHub web interface
```

### 2. Environment Management
- **Development**: Use `.env` with test keys
- **Production**: Use environment variables or GitHub Secrets
- **Team**: Share `.env.example` and setup instructions

### 3. Backup Strategy
- GitHub serves as primary backup
- Consider automated database backups for Supabase
- Document critical configurations in repository

### 4. Optional: GitHub Actions
Create `.github/workflows/ci.yml` for automated testing:
```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run lint
      - run: npm run build
```

## Troubleshooting

### Common Issues

**Error: "remote origin already exists"**
```bash
git remote remove origin
git remote add origin https://github.com/USERNAME/REPO.git
```

**Error: "Authentication failed"**
- Verify GitHub credentials
- Use personal access token if 2FA enabled
- Check repository permissions

**Large file warnings**
- Check for accidentally committed `node_modules/`
- Review `.gitignore` for missing entries
- Use `git rm --cached filename` to unstage

### File Size Considerations
Current project structure should be fine, but monitor:
- `node_modules/` (should be ignored)
- `dist/` build files (should be ignored)
- Large binary files (consider Git LFS if needed)

## Next Steps After GitHub Integration

1. **Team Setup**: Add collaborators and set up branch protection
2. **CI/CD Pipeline**: Consider GitHub Actions for automated testing
3. **Issue Tracking**: Use GitHub Issues for bug reports and features
4. **Project Management**: Set up GitHub Projects for task tracking
5. **Documentation**: Expand README with detailed setup instructions
6. **Release Management**: Plan versioning and release strategy

## Contact & Support
- **Project Documentation**: See `CLAUDE.md` for detailed technical information
- **Development Commands**: See `package.json` scripts section
- **Database Schema**: Check `supabase/migrations/` directory
- **Edge Functions**: Located in `supabase/functions/` directory

---

**Created**: September 2025  
**Last Updated**: September 2025  
**Version**: 1.0