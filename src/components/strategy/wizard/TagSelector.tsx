
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, Plus } from 'lucide-react';

interface TagSelectorProps {
  predefinedTags: string[];
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
  placeholder?: string;
  allowCustom?: boolean;
}

const TagSelector: React.FC<TagSelectorProps> = ({
  predefinedTags,
  selectedTags = [], // Default to empty array
  onTagsChange,
  placeholder = "Select tags",
  allowCustom = true
}) => {
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customTag, setCustomTag] = useState('');

  // Ensure selectedTags is always an array
  const safeSelectedTags = Array.isArray(selectedTags) ? selectedTags : [];

  const toggleTag = (tag: string) => {
    if (safeSelectedTags.includes(tag)) {
      onTagsChange(safeSelectedTags.filter(t => t !== tag));
    } else {
      onTagsChange([...safeSelectedTags, tag]);
    }
  };

  const addCustomTag = () => {
    if (customTag.trim() && !safeSelectedTags.includes(customTag.trim())) {
      onTagsChange([...safeSelectedTags, customTag.trim()]);
      setCustomTag('');
      setShowCustomInput(false);
    }
  };

  const removeTag = (tag: string) => {
    onTagsChange(safeSelectedTags.filter(t => t !== tag));
  };

  return (
    <div className="space-y-3">
      {/* Selected Tags */}
      {safeSelectedTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {safeSelectedTags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center px-3 py-1 bg-blue-500 text-white text-sm rounded-full"
            >
              {tag}
              <button
                onClick={() => removeTag(tag)}
                className="ml-2 hover:bg-blue-600 rounded-full p-0.5 focus:outline-none focus:ring-2 focus:ring-blue-300"
                aria-label={`Remove ${tag}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Predefined Tags */}
      <div className="flex flex-wrap gap-2">
        {predefinedTags.map((tag) => (
          <Button
            key={tag}
            variant="outline"
            size="sm"
            onClick={() => toggleTag(tag)}
            className={`
              text-sm transition-all duration-200 focus:ring-2 focus:ring-blue-500
              ${safeSelectedTags.includes(tag)
                ? 'bg-blue-500 text-white border-blue-500 hover:bg-blue-600'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border-gray-300'
              }
            `}
            role="button"
            aria-pressed={safeSelectedTags.includes(tag)}
            aria-label={`${safeSelectedTags.includes(tag) ? 'Remove' : 'Add'} ${tag}`}
          >
            {tag}
          </Button>
        ))}

        {/* Custom Tag Button */}
        {allowCustom && !showCustomInput && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCustomInput(true)}
            className="bg-green-100 hover:bg-green-200 text-green-700 border-green-300 focus:ring-2 focus:ring-green-500"
            aria-label="Add custom tag"
          >
            <Plus className="w-4 h-4 mr-1" />
            Custom
          </Button>
        )}
      </div>

      {/* Custom Tag Input */}
      {showCustomInput && (
        <div className="flex gap-2">
          <Input
            value={customTag}
            onChange={(e) => setCustomTag(e.target.value)}
            placeholder="Enter custom tag..."
            className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-500 focus:ring-2 focus:ring-blue-500"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCustomTag();
              } else if (e.key === 'Escape') {
                setShowCustomInput(false);
                setCustomTag('');
              }
            }}
            autoFocus
            aria-label="Custom tag input"
          />
          <Button
            onClick={addCustomTag}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 text-white focus:ring-2 focus:ring-blue-500"
          >
            Add
          </Button>
          <Button
            onClick={() => {
              setShowCustomInput(false);
              setCustomTag('');
            }}
            variant="outline"
            size="sm"
            className="bg-gray-200 hover:bg-gray-300 text-gray-800 border-gray-300 focus:ring-2 focus:ring-gray-500"
          >
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
};

export default TagSelector;
