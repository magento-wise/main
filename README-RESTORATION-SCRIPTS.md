# Database Restoration Scripts

## 🚨 Emergency Recovery Scripts

### **Primary Restoration Scripts (KEEP)**

#### 1. `create-all-essential-tables.sql`
**Purpose**: Creates all essential tables from scratch
**When to use**: After database restoration when tables are missing
**Status**: ✅ Production Ready

#### 2. `fix-table-structure.sql`
**Purpose**: Fixes column name mismatches and recreates tables with correct structure
**When to use**: When getting column errors after restoration
**Status**: ✅ Production Ready

#### 3. `restore-custom-instructions-simple.sql`
**Purpose**: Restores custom instructions for all users
**When to use**: After table creation to restore user preferences
**Status**: ✅ Production Ready

#### 4. `create-missing-tables-after-restoration.sql`
**Purpose**: Creates missing tables after database restoration
**When to use**: When specific tables are missing after backup restoration
**Status**: ✅ Production Ready

### **User Management Scripts (KEEP)**

#### 5. `email-based-user-lookup.sql`
**Purpose**: Email-based user management functions
**When to use**: For user management by email address
**Status**: ✅ Production Ready

#### 6. `comprehensive-user-restoration.sql`
**Purpose**: Complete user restoration with authentication
**When to use**: When users exist in auth but not in customers table
**Status**: ✅ Production Ready

#### 7. `alternative-user-restoration.sql`
**Purpose**: User restoration without admin privileges
**When to use**: When you can't create auth.users directly
**Status**: ✅ Production Ready

## 📋 Usage Instructions

### **Complete System Restoration:**
1. Restore database from backup
2. Run `create-all-essential-tables.sql`
3. Run `fix-table-structure.sql` (if needed)
4. Run `restore-custom-instructions-simple.sql`

### **User Data Only Restoration:**
1. Run `comprehensive-user-restoration.sql` OR `alternative-user-restoration.sql`
2. Run `restore-custom-instructions-simple.sql`

## 🗑️ Scripts to Ignore/Delete

### **Debug Scripts (IGNORE):**
- `check-customers-structure.sql`
- `check-existing-data.sql`
- `safe-data-recovery.sql`

### **Failed Versions (IGNORE):**
- `restore-custom-instructions.sql`
- `restore-custom-instructions-fixed.sql`

## 🎯 Current System Status

After successful restoration:
- ✅ 7 users restored
- ✅ 54 YouTube channels restored
- ✅ 28 custom instructions restored
- ✅ All tables and functions working

## 📞 Emergency Contact

If you need to restore the system again:
1. Use Supabase backup restoration
2. Run the scripts in order listed above
3. Verify with final status check
