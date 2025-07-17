-- Try to create one trigger at a time to debug the issue
CREATE TRIGGER trigger_advance_article_workflow
    BEFORE UPDATE ON articles
    FOR EACH ROW
    EXECUTE FUNCTION advance_article_workflow();