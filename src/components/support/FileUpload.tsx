
import React from 'react';
import { Upload, FileText, Image, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';

interface FileUploadProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
  dragActive: boolean;
  onDragStateChange: (active: boolean) => void;
}

export const FileUpload = ({ files, onFilesChange, dragActive, onDragStateChange }: FileUploadProps) => {
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      onDragStateChange(true);
    } else if (e.type === 'dragleave') {
      onDragStateChange(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onDragStateChange(false);
    
    const droppedFiles = Array.from(e.dataTransfer.files);
    handleFiles(droppedFiles);
  };

  const handleFiles = (newFiles: File[]) => {
    const validFiles = newFiles.filter(file => {
      const validTypes = ['image/png', 'image/jpeg', 'image/gif', 'application/pdf', 'application/msword', 'text/plain'];
      const maxSize = 10 * 1024 * 1024; // 10MB
      
      if (!validTypes.includes(file.type)) {
        toast({
          title: "Invalid file type",
          description: "Please use PNG, JPG, PDF, or DOC files",
          variant: "destructive",
        });
        return false;
      }
      
      if (file.size > maxSize) {
        toast({
          title: "File too large",
          description: "File size must be less than 10MB",
          variant: "destructive",
        });
        return false;
      }
      
      return true;
    });
    
    const totalSize = [...files, ...validFiles].reduce((sum, file) => sum + file.size, 0);
    if (totalSize > 25 * 1024 * 1024) {
      toast({
        title: "Total size exceeded",
        description: "Total file size must be less than 25MB",
        variant: "destructive",
      });
      return;
    }
    
    onFilesChange([...files, ...validFiles]);
  };

  const removeFile = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) {
      return <Image className="h-4 w-4" />;
    }
    return <FileText className="h-4 w-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-2">
      <Label>Attachments</Label>
      <div
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-all duration-200 ${
          dragActive 
            ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 transform scale-[1.02]' 
            : 'border-gray-300 hover:border-gray-400 dark:border-gray-700 dark:hover:border-gray-600'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <Upload className={`h-8 w-8 mx-auto mb-2 transition-colors ${
          dragActive ? 'text-purple-500' : 'text-gray-400'
        }`} />
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
          {dragActive ? 'Drop files here!' : 'Drop files here or click to browse'}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          PNG, JPG, PDF, DOC files up to 10MB each (25MB total)
        </p>
        <input
          type="file"
          multiple
          accept=".png,.jpg,.jpeg,.gif,.pdf,.doc,.docx,.txt"
          className="hidden"
          id="fileInput"
          onChange={(e) => {
            if (e.target.files) {
              handleFiles(Array.from(e.target.files));
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-2"
          onClick={() => document.getElementById('fileInput')?.click()}
        >
          Choose Files
        </Button>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="space-y-2">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {files.length} file(s) selected ({formatFileSize(files.reduce((sum, file) => sum + file.size, 0))})
          </div>
          {files.map((file, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg transition-all hover:bg-gray-100 dark:hover:bg-gray-700">
              <div className="flex items-center gap-3">
                {getFileIcon(file)}
                <div>
                  <div className="text-sm font-medium">{file.name}</div>
                  <div className="text-xs text-gray-500">({formatFileSize(file.size)})</div>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeFile(index)}
                className="hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/20"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
