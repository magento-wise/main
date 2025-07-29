# YouTube API Setup Guide

## Overview

To use the YouTube channel validation and monitoring features, you need to set up YouTube Data API v3 keys. This guide will walk you through the process step by step.

## Prerequisites

- A Google account
- Access to Google Cloud Console
- Admin access to the AuthorityRank application

## Step 1: Create a Google Cloud Project

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Click on the project dropdown at the top of the page
3. Click "New Project"
4. Enter a project name (e.g., "AuthorityRank YouTube API")
5. Click "Create"

## Step 2: Enable YouTube Data API v3

1. In your new project, go to the [APIs & Services > Library](https://console.cloud.google.com/apis/library)
2. Search for "YouTube Data API v3"
3. Click on "YouTube Data API v3"
4. Click "Enable"

## Step 3: Create API Credentials

1. Go to [APIs & Services > Credentials](https://console.cloud.google.com/apis/credentials)
2. Click "Create Credentials" > "API Key"
3. Your new API key will be displayed
4. **Important**: Copy the API key immediately as it won't be shown again

## Step 4: Configure API Key Restrictions (Recommended)

1. Click on the API key you just created
2. Under "Application restrictions", select "HTTP referrers" or "None" for testing
3. Under "API restrictions", select "Restrict key"
4. Select "YouTube Data API v3" from the dropdown
5. Click "Save"

## Step 5: Add API Key to AuthorityRank

1. Log into your AuthorityRank admin dashboard
2. Navigate to **Admin Dashboard** > **YouTube Management**
3. In the "Add YouTube API Key" section, paste your API key
4. Click "Add API Key"
5. The system will validate the key before saving

## API Key Format

YouTube API keys should:
- Start with `AIza`
- Be at least 35 characters long
- Look like: `AIzaSyC1234567890abcdefghijklmnopqrstuvwxyz`

## Channel Input Formats

The system now supports multiple input formats for adding YouTube channels:

### Channel ID
- **Format**: `UC_x5XG1OV2P6uZZ5FSM9Ttw`
- **Description**: Direct channel ID (24 characters starting with UC)

### Channel URL
- **Format**: `https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw`
- **Description**: Full channel URL with channel ID

### Handle URL (Recommended)
- **Format**: `https://www.youtube.com/@username`
- **Description**: Modern YouTube handle format
- **Example**: `https://www.youtube.com/@thecalumjohnsonshow`

### Custom URL
- **Format**: `https://www.youtube.com/c/username`
- **Description**: Legacy custom URL format

### Legacy User URL
- **Format**: `https://www.youtube.com/user/username`
- **Description**: Legacy user URL format

## How Channel Resolution Works

1. **Direct Channel ID**: If you provide a channel ID (UC...), it's used directly
2. **URL Parsing**: The system extracts the identifier from various URL formats
3. **API Resolution**: For usernames/handles, the system uses YouTube API to find the actual channel ID
4. **Validation**: The resolved channel ID is validated against the YouTube API

## Quota Management

- **Daily Quota**: Each API key has a default quota of 10,000 units per day
- **Quota Reset**: Quotas reset daily at midnight Pacific Time
- **Usage Tracking**: The system tracks usage and automatically rotates keys when needed
- **Multiple Keys**: You can add multiple API keys for redundancy

## Troubleshooting

### "Invalid API Key" Error
- Ensure the API key starts with `AIza`
- Verify the key is copied correctly (no extra spaces)
- Check that YouTube Data API v3 is enabled in your Google Cloud project

### "Quota Exceeded" Error
- Wait until the next day for quota reset
- Add additional API keys for redundancy
- Consider upgrading your Google Cloud project quota

### "Channel Not Found" Error
- Verify the channel URL or ID is correct
- Ensure the channel is public and accessible
- Check that the channel ID is 24 characters long (if using direct ID)

### "Invalid YouTube channel URL or ID format" Error
- Use one of the supported URL formats listed above
- Make sure the URL is complete and properly formatted
- For channel IDs, ensure they start with "UC" and are 24 characters long

## Security Best Practices

1. **Restrict API Keys**: Always set up API restrictions in Google Cloud Console
2. **Monitor Usage**: Regularly check your API key usage in the admin dashboard
3. **Rotate Keys**: Consider rotating API keys periodically
4. **Limit Access**: Only share API keys with trusted team members

## Support

If you encounter issues:
1. Check the error messages in the admin dashboard
2. Verify your Google Cloud Console settings
3. Contact support with specific error details

## Quick Reference

- **Google Cloud Console**: https://console.cloud.google.com/
- **YouTube Data API v3**: https://developers.google.com/youtube/v3
- **API Quotas**: https://developers.google.com/youtube/v3/getting-started#quota 