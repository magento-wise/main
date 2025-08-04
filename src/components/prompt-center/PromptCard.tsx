import { useState } from 'react';
import { UserPrompt } from '@/hooks/useUserPrompts';
import { supabase } from '@/lib/supabaseClient';
export function PromptCard({ user }: { user: UserPrompt }) {
const [editing, setEditing] = useState(false);
const [prompt, setPrompt] = useState(user.custom_prompt || '');
const [saving, setSaving] = useState(false);
const savePrompt = async () => {
setSaving(true);
const { error } = await supabase.from('user_prompts').upsert({
user_id: user.user_id,
custom_prompt: prompt,
updated_at: new Date().toISOString()
});
setSaving(false);
setEditing(false);
if (error) {
alert('Error saving prompt: ' + error.message);
} else {
alert('Prompt saved successfully');
}
};
return (
<div className="border rounded-md shadow-sm p-4 bg-white dark:bg-gray-900 space-y-2">
<div className="text-sm text-gray-500">{user.email}</div>
<div className="font-semibold">{user.full_name}</div>
{editing ? (
<>
<textarea
className="w-full border p-2 rounded text-sm"
rows={6}
value={prompt}
onChange={(e) => setPrompt(e.target.value)}
/>
<div className="flex gap-2">
<button
className="px-3 py-1 bg-blue-600 text-white rounded text-sm"
onClick={savePrompt}
disabled={saving}
>
{saving ? 'Saving...' : 'Save'}
</button>
<button
className="px-3 py-1 bg-gray-400 text-white rounded text-sm"
onClick={() => {
setEditing(false);
setPrompt(user.custom_prompt || '');
}}
>
Cancel
</button>
</div>
</>
) : (
<>
<pre className="text-sm whitespace-pre-wrap">{prompt || <i>No prompt defined</i>}</pre>
<div className="text-xs text-gray-400">Updated: {new Date(user.updated_at).toLocaleString()}</div>
<button
className="mt-2 text-xs text-blue-600 hover:underline"
onClick={() => setEditing(true)}
>
Edit Prompt
</button>
</>
)}
</div>
);
}