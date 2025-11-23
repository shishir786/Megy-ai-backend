# Admin Seeder

This seeder allows you to create, remove, and list admin accounts, including the initial super admin account needed after deployment.

## Commands

### Seed Super Admin

Creates a super admin account in the database:

```bash
pnpm admin:seed
```

### Remove Super Admin

Removes the super admin account from the database:

```bash
pnpm admin:remove
```

### List All Admins

Lists all admin accounts in the database:

```bash
pnpm admin:list
```

## Environment Variables

Configure the super admin credentials in your `.env` file:

```env
# Super Admin Credentials (optional - defaults provided)
SUPER_ADMIN_EMAIL=superadmin@yourcompany.com
SUPER_ADMIN_MOBILE=+1234567890
SUPER_ADMIN_PASSWORD=YourSecurePassword123!
```

### Default Values

If environment variables are not set, these defaults will be used:

- **Email:** `superadmin@example.com`
- **Mobile:** `+1234567890`
- **Password:** `SuperAdmin123!`
- **Role:** `superadmin`

## Post-Deployment Setup

After deploying your application, follow these steps:

1. **Set environment variables** in your production environment:

   ```bash
   SUPER_ADMIN_EMAIL=admin@yourcompany.com
   SUPER_ADMIN_MOBILE=+1234567890
   SUPER_ADMIN_PASSWORD=SecurePassword123!
   MONGODB_URI=your_mongodb_connection_string
   ```

2. **Run the seeder** to create the super admin:

   ```bash
   pnpm admin:seed
   ```

3. **Login** with the super admin credentials at:

   ```
   POST /api/v1/admin/login
   ```

4. **Change the password immediately** after first login:
   ```
   POST /api/v1/admin/change-password
   ```

## Security Best Practices

⚠️ **IMPORTANT SECURITY NOTES:**

1. **Change Default Password:** Always change the super admin password immediately after first login
2. **Use Strong Passwords:** Use passwords with at least 12 characters, including uppercase, lowercase, numbers, and special characters
3. **Secure Environment Variables:** Never commit `.env` files with real credentials to version control
4. **Rotate Credentials:** Regularly update admin passwords
5. **Limit Access:** Only create super admin accounts for trusted personnel

## Example Usage

### 1. First-time deployment:

```bash
# Set your credentials in .env
echo "SUPER_ADMIN_EMAIL=admin@yourcompany.com" >> .env
echo "SUPER_ADMIN_PASSWORD=YourSecurePassword!" >> .env

# Run the seeder
pnpm admin:seed
```

Output:

```
✅ Connected to MongoDB
✅ Super admin created successfully!
📧 Email: admin@yourcompany.com
📱 Mobile: +1234567890
🔐 Password: YourSecurePassword!

⚠️  IMPORTANT: Change the password after first login!
✅ Database connection closed
```

### 2. Check existing admins:

```bash
pnpm admin:list
```

Output:

```
✅ Connected to MongoDB

📋 Total Admins: 1

1. Super Admin
   Email: admin@yourcompany.com
   Mobile: +1234567890
   Role: superadmin
   Created: Wed Nov 19 2025 06:04:23 GMT+0600

✅ Database connection closed
```

### 3. Re-seeding (if needed):

```bash
# Remove existing super admin
pnpm admin:remove

# Create new super admin
pnpm admin:seed
```

## Troubleshooting

### Super admin already exists

```
⚠️  Super admin already exists with email: superadmin@example.com
   Skipping seeding...
```

**Solution:** Use `pnpm admin:remove` first, or use a different email in `.env`

### Mobile number already exists

```
⚠️  Admin with mobile number already exists: +1234567890
   Please update SUPER_ADMIN_MOBILE in .env file
```

**Solution:** Change `SUPER_ADMIN_MOBILE` in your `.env` file

### MongoDB connection error

```
❌ MongoDB connection error: ...
```

**Solution:** Verify your `MONGODB_URI` is correct in `.env`

## Integration with CI/CD

Add the seeder to your deployment pipeline:

### Example (GitHub Actions):

```yaml
- name: Seed Super Admin
  run: pnpm admin:seed
  env:
    MONGODB_URI: ${{ secrets.MONGODB_URI }}
    SUPER_ADMIN_EMAIL: ${{ secrets.SUPER_ADMIN_EMAIL }}
    SUPER_ADMIN_PASSWORD: ${{ secrets.SUPER_ADMIN_PASSWORD }}
```

### Example (Docker):

```dockerfile
# In your Dockerfile or docker-compose.yml
RUN pnpm admin:seed
```

### Example (Heroku):

```bash
heroku run pnpm admin:seed
```

## Notes

- The seeder is idempotent - it won't create duplicate super admins
- Passwords are automatically hashed using bcrypt before storage
- The super admin role has full access to all admin features
- You can create multiple admin accounts through the API after the super admin is set up
