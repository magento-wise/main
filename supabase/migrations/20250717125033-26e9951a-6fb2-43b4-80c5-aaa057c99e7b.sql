-- Test the trigger by manually calling it for an existing article
SELECT trigger_article_generation() FROM articles WHERE id = '3370e15e-4973-4e18-bbc0-91854b850910' LIMIT 1;