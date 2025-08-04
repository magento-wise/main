import { useUserPrompts } from '@/hooks/useUserPrompts';
import { PromptCard } from './PromptCard';

const PromptCenterPage = () => {
  const { prompts, loading, error } = useUserPrompts();

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="text-red-500">Error: {error}</p>;

  return (
    <div className="space-y-4">
      {prompts.map((user) => (
        <PromptCard key={user.user_id} user={user} />
      ))}
    </div>
  );
};