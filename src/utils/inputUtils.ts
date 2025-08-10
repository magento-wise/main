/**
 * Centralized input handling utilities to eliminate duplicacy across the codebase
 */

import { useState, useCallback } from 'react';

/**
 * Generic input change handler for form fields
 * @param setFormData - State setter function
 * @param field - Field name to update
 * @returns Input change handler function
 */
export const createInputHandler = <T extends Record<string, any>>(
  setFormData: React.Dispatch<React.SetStateAction<T>>,
  field: keyof T
) => {
  return (value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };
};

/**
 * Generic input change handler for form fields with event
 * @param setFormData - State setter function
 * @param field - Field name to update
 * @returns Input change handler function
 */
export const createInputChangeHandler = <T extends Record<string, any>>(
  setFormData: React.Dispatch<React.SetStateAction<T>>,
  field: keyof T
) => {
  return (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { value, type, checked } = event.target;
    setFormData(prev => ({
      ...prev,
      [field]: type === 'checkbox' ? checked : value
    }));
  };
};

/**
 * WordPress-specific input change handler
 * @param setFormData - State setter function
 * @param field - Field name to update
 * @returns WordPress input change handler function
 */
export const createWpInputHandler = <T extends Record<string, any>>(
  setFormData: React.Dispatch<React.SetStateAction<T>>,
  field: keyof T
) => {
  return (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { value, type, checked } = event.target;
    setFormData(prev => ({
      ...prev,
      [field]: type === 'checkbox' ? checked : value
    }));
  };
};

/**
 * Advanced settings input change handler
 * @param setFormData - State setter function
 * @param field - Field name to update
 * @returns Advanced settings input change handler function
 */
export const createAdvancedSettingHandler = <T extends Record<string, any>>(
  setFormData: React.Dispatch<React.SetStateAction<T>>,
  field: keyof T
) => {
  return (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { value, type, checked } = event.target;
    setFormData(prev => ({
      ...prev,
      [field]: type === 'checkbox' ? checked : value
    }));
  };
};

/**
 * Field change handler for form validation
 * @param setFormData - State setter function
 * @param setErrors - Error state setter function
 * @param field - Field name to update
 * @param validator - Optional validation function
 * @returns Field change handler function
 */
export const createFieldChangeHandler = <T extends Record<string, any>>(
  setFormData: React.Dispatch<React.SetStateAction<T>>,
  setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>,
  field: keyof T,
  validator?: (value: any) => string | null
) => {
  return (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { value, type, checked } = event.target;
    const fieldValue = type === 'checkbox' ? checked : value;
    
    setFormData(prev => ({
      ...prev,
      [field]: fieldValue
    }));

    // Clear error for this field
    setErrors(prev => ({
      ...prev,
      [field]: ''
    }));

    // Run validation if provided
    if (validator) {
      const error = validator(fieldValue);
      if (error) {
        setErrors(prev => ({
          ...prev,
          [field]: error
        }));
      }
    }
  };
};

/**
 * Array field change handler for dynamic arrays
 * @param setFormData - State setter function
 * @param field - Array field name
 * @param index - Array index to update
 * @returns Array field change handler function
 */
export const createArrayFieldHandler = <T extends Record<string, any[]>>(
  setFormData: React.Dispatch<React.SetStateAction<T>>,
  field: keyof T
) => {
  return (index: number, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].map((item, i) => i === index ? value : item)
    }));
  };
};

/**
 * Add item to array field
 * @param setFormData - State setter function
 * @param field - Array field name
 * @param newItem - Item to add
 * @returns Add item handler function
 */
export const createAddArrayItemHandler = <T extends Record<string, any[]>>(
  setFormData: React.Dispatch<React.SetStateAction<T>>,
  field: keyof T
) => {
  return (newItem: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: [...prev[field], newItem]
    }));
  };
};

/**
 * Remove item from array field
 * @param setFormData - State setter function
 * @param field - Array field name
 * @returns Remove item handler function
 */
export const createRemoveArrayItemHandler = <T extends Record<string, any[]>>(
  setFormData: React.Dispatch<React.SetStateAction<T>>,
  field: keyof T
) => {
  return (index: number) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };
};

/**
 * Tab change handler
 * @param setActiveTab - Active tab state setter
 * @returns Tab change handler function
 */
export const createTabChangeHandler = (
  setActiveTab: React.Dispatch<React.SetStateAction<string>>
) => {
  return (tab: string) => {
    setActiveTab(tab);
  };
};

/**
 * Toggle handler for boolean fields
 * @param setFormData - State setter function
 * @param field - Boolean field name
 * @returns Toggle handler function
 */
export const createToggleHandler = <T extends Record<string, any>>(
  setFormData: React.Dispatch<React.SetStateAction<T>>,
  field: keyof T
) => {
  return () => {
    setFormData(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };
};

/**
 * Section toggle handler for expandable sections
 * @param setExpandedSections - Expanded sections state setter
 * @returns Section toggle handler function
 */
export const createSectionToggleHandler = (
  setExpandedSections: React.Dispatch<React.SetStateAction<Set<string>>>
) => {
  return (sectionId: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  };
};

/**
 * Selection toggle handler for selectable items
 * @param setSelectedItems - Selected items state setter
 * @returns Selection toggle handler function
 */
export const createSelectionToggleHandler = (
  setSelectedItems: React.Dispatch<React.SetStateAction<Set<string>>>
) => {
  return (itemId: string) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };
};

/**
 * Select all handler for bulk operations
 * @param setSelectedItems - Selected items state setter
 * @param allItems - Array of all available items
 * @returns Select all handler function
 */
export const createSelectAllHandler = (
  setSelectedItems: React.Dispatch<React.SetStateAction<Set<string>>>,
  allItems: string[]
) => {
  return () => {
    setSelectedItems(new Set(allItems));
  };
};

/**
 * Clear selection handler
 * @param setSelectedItems - Selected items state setter
 * @returns Clear selection handler function
 */
export const createClearSelectionHandler = (
  setSelectedItems: React.Dispatch<React.SetStateAction<Set<string>>>
) => {
  return () => {
    setSelectedItems(new Set());
  };
};

/**
 * Hook for managing form data with input handlers
 * @param initialState - Initial form state
 * @returns Form data, input handlers, and state setters
 */
export const useFormHandlers = <T extends Record<string, any>>(initialState: T) => {
  const [formData, setFormData] = useState<T>(initialState);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleInputChange = useCallback(
    (field: keyof T) => createInputChangeHandler(setFormData, field),
    []
  );

  const handleWpInputChange = useCallback(
    (field: keyof T) => createWpInputHandler(setFormData, field),
    []
  );

  const handleAdvancedSettingChange = useCallback(
    (field: keyof T) => createAdvancedSettingHandler(setFormData, field),
    []
  );

  const handleFieldChange = useCallback(
    (field: keyof T, validator?: (value: any) => string | null) => 
      createFieldChangeHandler(setFormData, setErrors, field, validator),
    []
  );

  return {
    formData,
    setFormData,
    errors,
    setErrors,
    handleInputChange,
    handleWpInputChange,
    handleAdvancedSettingChange,
    handleFieldChange
  };
};
