#!/bin/bash

# Build the project
npm run build

# Create deployment package
tar -czf sales-analysis-app.tar.gz dist/

# Upload to server (replace with your server details)
# scp sales-analysis-app.tar.gz user@yourserver.com:/var/www/

# SSH to server and extract
# ssh user@yourserver.com "cd /var/www && tar -xzf sales-analysis-app.tar.gz"

echo "Build completed. Upload sales-analysis-app.tar.gz to your server."