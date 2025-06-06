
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
  selectedTags,
  onTagsChange,
  placeholder = "Select tags",
  allowCustom = true
}) => {
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customTag, setCustomTag] = useState('');

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      onTagsChange(selectedTags.filter(t => t !== tag));
    } else {
      onTagsChange([...selectedTags, tag]);
    }
  };

  const addCustomTag = () => {
    if (customTag.trim() && !selectedTags.includes(customTag.trim())) {
      onTagsChange([...selectedTags, customTag.trim()]);
      setCustomTag('');
      setShowCustomInput(false);
    }
  };

  const removeTag = (tag: string) => {
    onTagsChange(selectedTags.filter(t => t !== tag));
  };

  return (
    <div className="space-y-3">
      {/* Selected Tags */}
      {selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedTags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center px-3 py-1 bg-purple-600 text-white text-sm rounded-full"
            >
              {tag}
              <button
                onClick={() => removeTag(tag)}
                className="ml-2 hover:bg-purple-700 rounded-full p-0.5"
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
              border-white/20 text-sm transition-all duration-200
              ${selectedTags.includes(tag)
                ? 'bg-purple-600 text-white border-purple-600 hover:bg-purple-700'
                : 'text-white hover:bg-white/10 hover:border-white/30'
              }
            `}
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
            className="border-white/20 text-white hover:bg-white/10 hover:border-white/30"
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
            className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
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
          />
          <Button
            onClick={addCustomTag}
            size="sm"
            className="bg-purple-600 hover:bg-purple-700 text-white"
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
            className="border-white/20 text-white hover:bg-white/10"
          >
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
};

export default TagSelector;
