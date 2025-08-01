import React from 'react'
import { cn } from '@/lib/utils'

interface HighlightedTextProps {
  text: string
  searchTerms: string[]
  className?: string
  highlightClassName?: string
  maxLength?: number
}

export function HighlightedText({
  text,
  searchTerms,
  className,
  highlightClassName = 'bg-yellow-200 px-1 rounded font-medium',
  maxLength
}: HighlightedTextProps) {
  // Truncate text if maxLength is specified
  const displayText = maxLength && text.length > maxLength 
    ? `${text.substring(0, maxLength)}...` 
    : text

  // If no search terms, return plain text
  if (!searchTerms || searchTerms.length === 0) {
    return <span className={className}>{displayText}</span>
  }

  // Filter out short terms and escape regex special characters
  const validTerms = searchTerms
    .filter(term => term && term.length > 1)
    .map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))

  if (validTerms.length === 0) {
    return <span className={className}>{displayText}</span>
  }

  // Create regex pattern for all search terms
  const pattern = new RegExp(`(${validTerms.join('|')})`, 'gi')
  
  // Split text by matches
  const parts = displayText.split(pattern)
  
  return (
    <span className={className}>
      {parts.map((part, index) => {
        // Check if this part matches any search term
        const isHighlight = validTerms.some(term => 
          new RegExp(term, 'i').test(part)
        )
        
        return isHighlight ? (
          <mark key={index} className={highlightClassName}>
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        )
      })}
    </span>
  )
}

interface SearchSnippetProps {
  text: string
  searchTerms: string[]
  maxLength?: number
  contextLength?: number
  className?: string
}

export function SearchSnippet({
  text,
  searchTerms,
  maxLength = 200,
  contextLength = 50,
  className
}: SearchSnippetProps) {
  if (!searchTerms || searchTerms.length === 0) {
    return (
      <span className={className}>
        {text.length > maxLength ? `${text.substring(0, maxLength)}...` : text}
      </span>
    )
  }

  const validTerms = searchTerms.filter(term => term && term.length > 1)
  
  if (validTerms.length === 0) {
    return (
      <span className={className}>
        {text.length > maxLength ? `${text.substring(0, maxLength)}...` : text}
      </span>
    )
  }

  // Find the first occurrence of any search term
  const lowerText = text.toLowerCase()
  let firstMatchIndex = -1
  let matchedTerm = ''

  for (const term of validTerms) {
    const index = lowerText.indexOf(term.toLowerCase())
    if (index !== -1 && (firstMatchIndex === -1 || index < firstMatchIndex)) {
      firstMatchIndex = index
      matchedTerm = term
    }
  }

  if (firstMatchIndex === -1) {
    // No matches found, return truncated text
    return (
      <span className={className}>
        {text.length > maxLength ? `${text.substring(0, maxLength)}...` : text}
      </span>
    )
  }

  // Extract snippet around the match
  const start = Math.max(0, firstMatchIndex - contextLength)
  const end = Math.min(text.length, firstMatchIndex + matchedTerm.length + contextLength)
  const snippet = text.substring(start, end)
  
  // Add ellipsis if we truncated
  const prefix = start > 0 ? '...' : ''
  const suffix = end < text.length ? '...' : ''
  const fullSnippet = `${prefix}${snippet}${suffix}`

  return (
    <HighlightedText
      text={fullSnippet}
      searchTerms={validTerms}
      className={className}
    />
  )
}