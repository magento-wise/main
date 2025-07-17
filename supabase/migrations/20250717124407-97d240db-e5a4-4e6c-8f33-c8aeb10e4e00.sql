-- Add the missing triggers for article workflow
DROP TRIGGER IF EXISTS trigger_advance_article_workflow ON articles;
DROP TRIGGER IF EXISTS trigger_article_generation ON articles;

-- Create trigger for article workflow progression
CREATE TRIGGER trigger_advance_article_workflow
    BEFORE UPDATE ON articles
    FOR EACH ROW
    EXECUTE FUNCTION advance_article_workflow();

-- Create trigger for article generation
CREATE TRIGGER trigger_article_generation
    AFTER INSERT ON articles
    FOR EACH ROW
    EXECUTE FUNCTION trigger_article_generation();