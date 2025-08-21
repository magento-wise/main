# AuthorityRank - YouTube Content Management System

## Recent Updates

### 🎯 Customer Usage Tracking System (Latest)

**Branch:** `Dev`  
**Date:** January 2025  
**Status:** ✅ Complete & Ready for Testing

#### **Overview**
Implemented a comprehensive customer usage tracking system that integrates with the existing billing plans management. The system provides real-time usage monitoring, dynamic limit enforcement, and upgrade suggestions based on admin-configured plan limits.

#### **Key Features**

##### **🔧 Admin Management (`/billing-plans`)**
- **Dynamic Plan Configuration**: Admin can set limits for each billing plan
- **Real-time Updates**: Changes immediately reflect in customer dashboards
- **Three Core Limits**:
  - 📄 **Articles per month** (`max_articles_per_month`)
  - 🎥 **YouTube channels** (`max_channels`)
  - ⏱️ **Scan frequency** (`scan_frequency_minutes`)

##### **👤 Customer Experience**
- **Usage Dashboard** on `/channels` page
- **Progress Bars** showing current usage vs. limits
- **Upgrade Suggestions** when approaching limits
- **Real-time Updates** when admin changes plan limits

#### **Technical Implementation**

##### **Database Integration**
```sql
-- Uses existing billing_plans table
SELECT * FROM billing_plans WHERE active = true;

-- Uses existing get_user_effective_limits function
SELECT * FROM get_user_effective_limits(user_id);
```

##### **Frontend Components**
- **`UsageProgressBar.tsx`**: Main usage display component
- **Integration Points**: `/channels` and `/articles` pages
- **Dynamic Styling**: Color-coded progress bars (green/yellow/red)

##### **Key Functions**
- **`get_user_effective_limits()`**: Calculates effective limits with overrides
- **Usage Calculation**: Real-time counting of articles and channels
- **Period Management**: Monthly billing cycle tracking

#### **User Flow**

##### **Admin Workflow**
1. **Access** `/dashboard/owner/billing-plans`
2. **Configure** plan limits (articles, channels, frequency)
3. **Activate/Deactivate** plans as needed
4. **Monitor** customer usage through system

##### **Customer Workflow**
1. **View** usage dashboard on `/channels` page
2. **Monitor** progress bars for articles and channels
3. **Receive** upgrade suggestions when approaching limits
4. **See** real-time updates when admin changes plans

#### **Screenshots & UI Elements**

##### **Customer Dashboard (`/channels`)**
```
Usage Dashboard
├── Articles This Month: 15/50 (30%)
├── YouTube Channels: 3/10 (30%)
├── Usage Timeline (7-day chart)
└── Billing Period Info
```

##### **Admin Management (`/billing-plans`)**
```
Billing Plans Table
├── Plan Name & Description
├── Price (USD)
├── Scan Frequency
├── Limits (Channels, Articles, Users)
├── Status (Active/Inactive)
└── Actions (Edit/Delete)
```

#### **Configuration Options**

##### **Plan Limits (Admin Configurable)**
- **Free Plan**: 10 articles/month, 2 channels, 12h scan
- **Starter Plan**: 50 articles/month, 5 channels, 6h scan
- **Pro Plan**: 200 articles/month, 15 channels, 3h scan
- **Agency Plan**: 1000 articles/month, 50 channels, 1h scan

##### **Usage Tracking**
- **Monthly Reset**: Automatic billing period management
- **Real-time Counting**: Articles and channels usage
- **Override Support**: Admin can set custom limits per user

#### **Testing Checklist**

##### **Admin Testing**
- [ ] Access `/dashboard/owner/billing-plans`
- [ ] Create new billing plan
- [ ] Edit existing plan limits
- [ ] Verify changes reflect in customer view
- [ ] Test plan activation/deactivation

##### **Customer Testing**
- [ ] View usage dashboard on `/channels`
- [ ] Check progress bars accuracy
- [ ] Verify upgrade suggestions
- [ ] Test with different plan limits
- [ ] Confirm real-time updates

#### **Technical Notes**

##### **Dependencies**
- **Existing Tables**: `billing_plans`, `customers`, `articles`, `youtube_channels`
- **Existing Functions**: `get_user_effective_limits()`
- **Frontend**: React components with Supabase integration

##### **Performance**
- **Efficient Queries**: Uses existing optimized functions
- **Caching**: Minimal database calls
- **Real-time**: Updates without page refresh

#### **Future Enhancements**
- **Usage Alerts**: Email notifications for limit approaches
- **Usage History**: Detailed monthly usage reports
- **Advanced Analytics**: Usage trends and predictions
- **Bulk Operations**: Admin tools for mass plan updates

---

## Previous Updates

### Smart YouTube Monitoring System
- Intelligent channel prioritization
- Lightweight scanning for efficiency
- Quota management and optimization

### YouTube Admin Functions Migration
- Moved YouTube functions to dedicated sidebar
- Created new admin pages for YouTube management
- Improved navigation and organization

### Onboarding Flow Improvements
- Enhanced website analysis
- Better channel completion process
- Improved user experience

---

## Getting Started

### Prerequisites
- Node.js 18+
- Supabase account
- YouTube API credentials

### Installation
```bash
npm install
npm run dev
```

### Environment Setup
Create `.env.local` with your Supabase credentials:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

---

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

## License

This project is proprietary software. All rights reserved.
