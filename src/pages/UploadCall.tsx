import React, { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Upload,
  File,
  Link as LinkIcon,
  Mic,
  Play,
  Pause,
  Square,
  CheckCircle,
  AlertCircle,
  Clock,
  FileAudio,
  Youtube,
  Cloud
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import CustomAlert from '@/components/ui/custom-alert'

interface UploadMethod {
  id: string
  name: string
  icon: React.ComponentType<{ className?: string }>
  description: string
  supported: boolean
}

const uploadMethods: UploadMethod[] = [
  {
    id: 'file',
    name: 'File Upload',
    icon: FileAudio,
    description: 'Upload MP3, WAV, M4A files directly',
    supported: true
  },
  {
    id: 'url',
    name: 'Audio URL',
    icon: LinkIcon,
    description: 'Provide a direct link to audio file',
    supported: true
  },
  {
    id: 'youtube',
    name: 'YouTube URL',
    icon: Youtube,
    description: 'Extract audio from YouTube videos',
    supported: true
  },
  {
    id: 'drive',
    name: 'Google Drive',
    icon: Cloud,
    description: 'Import from Google Drive',
    supported: false
  },
  {
    id: 'record',
    name: 'Live Recording',
    icon: Mic,
    description: 'Record call in real-time',
    supported: false
  }
]

export function UploadCall() {
  const navigate = useNavigate()
  const [activeMethod, setActiveMethod] = useState('file')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadComplete, setUploadComplete] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [audioUrl, setAudioUrl] = useState('')
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [callMetadata, setCallMetadata] = useState({
    customerName: '',
    customerCompany: '',
    callType: 'outbound',
    expectedDuration: '',
    notes: ''
  })

  // Custom alert state
  const [alertOpen, setAlertOpen] = useState(false)
  const [alertConfig, setAlertConfig] = useState({
    title: '',
    message: '',
    type: 'info' as const
  })

  // File upload handlers
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0]
      if (isValidAudioFile(file)) {
        setSelectedFile(file)
      }
    }
  }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      if (isValidAudioFile(file)) {
        setSelectedFile(file)
      }
    }
  }

  const isValidAudioFile = (file: File) => {
    const validTypes = ['audio/mp3', 'audio/wav', 'audio/m4a', 'audio/mpeg', 'audio/x-wav']
    const validExtensions = ['.mp3', '.wav', '.m4a']
    
    return validTypes.includes(file.type) || 
           validExtensions.some(ext => file.name.toLowerCase().endsWith(ext))
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const simulateUpload = async () => {
    setIsUploading(true)
    setUploadProgress(0)

    // Simulate upload progress
    for (let i = 0; i <= 100; i += 10) {
      await new Promise(resolve => setTimeout(resolve, 200))
      setUploadProgress(i)
    }

    setIsUploading(false)
    setUploadComplete(true)

    // Redirect to processing page after 2 seconds
    setTimeout(() => {
      navigate('/calls/processing/123')
    }, 2000)
  }

  const showAlert = (title: string, message: string, type: 'info' | 'warning' | 'error' | 'success' = 'info') => {
    setAlertConfig({ title, message, type })
    setAlertOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (activeMethod === 'file' && !selectedFile) {
      showAlert('File Required', 'Please select a file to upload', 'warning')
      return
    }
    
    if (activeMethod === 'url' && !audioUrl) {
      showAlert('Audio URL Required', 'Please provide an audio URL', 'warning')
      return
    }
    
    if (activeMethod === 'youtube' && !youtubeUrl) {
      showAlert('YouTube URL Required', 'Please provide a YouTube URL', 'warning')
      return
    }

    await simulateUpload()
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Upload Sales Call</h1>
        <p className="text-gray-600">
          Upload your sales call recording to get detailed analysis and insights
        </p>
      </div>

      {/* Upload Methods */}
      <Card>
        <CardHeader>
          <CardTitle>Choose Upload Method</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {uploadMethods.map((method) => {
              const Icon = method.icon
              return (
                <button
                  key={method.id}
                  onClick={() => method.supported && setActiveMethod(method.id)}
                  disabled={!method.supported}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    activeMethod === method.id
                      ? 'border-blue-500 bg-blue-50'
                      : method.supported
                      ? 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      : 'border-gray-100 bg-gray-50 cursor-not-allowed opacity-50'
                  }`}
                >
                  <Icon className={`w-8 h-8 mx-auto mb-2 ${
                    activeMethod === method.id ? 'text-blue-600' : 'text-gray-600'
                  }`} />
                  <h3 className="font-medium text-sm text-gray-900 mb-1">
                    {method.name}
                  </h3>
                  <p className="text-xs text-gray-600">{method.description}</p>
                  {!method.supported && (
                    <Badge variant="outline" className="mt-2 text-xs">
                      Coming Soon
                    </Badge>
                  )}
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Upload Form */}
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Upload Area */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Upload className="w-5 h-5" />
                  <span>Upload Audio</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs value={activeMethod} onValueChange={setActiveMethod}>
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="file">File Upload</TabsTrigger>
                    <TabsTrigger value="url">Audio URL</TabsTrigger>
                    <TabsTrigger value="youtube">YouTube</TabsTrigger>
                  </TabsList>

                  {/* File Upload */}
                  <TabsContent value="file" className="space-y-4">
                    <div
                      className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                        dragActive
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                    >
                      {selectedFile ? (
                        <div className="space-y-4">
                          <CheckCircle className="w-12 h-12 text-green-600 mx-auto" />
                          <div>
                            <h3 className="font-medium text-gray-900">{selectedFile.name}</h3>
                            <p className="text-sm text-gray-600">
                              {formatFileSize(selectedFile.size)}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setSelectedFile(null)}
                          >
                            Choose Different File
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <FileAudio className="w-12 h-12 text-gray-400 mx-auto" />
                          <div>
                            <h3 className="font-medium text-gray-900">
                              Drop your audio file here
                            </h3>
                            <p className="text-sm text-gray-600">
                              or click to browse files
                            </p>
                          </div>
                          <input
                            type="file"
                            accept="audio/*,.mp3,.wav,.m4a"
                            onChange={handleFileSelect}
                            className="hidden"
                            id="file-upload"
                          />
                          <Button type="button" variant="outline" asChild>
                            <label htmlFor="file-upload" className="cursor-pointer">
                              Browse Files
                            </label>
                          </Button>
                          <p className="text-xs text-gray-500">
                            Supported formats: MP3, WAV, M4A (Max 100MB)
                          </p>
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  {/* URL Upload */}
                  <TabsContent value="url" className="space-y-4">
                    <div>
                      <Label htmlFor="audio-url">Audio File URL</Label>
                      <Input
                        id="audio-url"
                        type="url"
                        placeholder="https://example.com/audio.mp3"
                        value={audioUrl}
                        onChange={(e) => setAudioUrl(e.target.value)}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Provide a direct link to an audio file (MP3, WAV, M4A)
                      </p>
                    </div>
                  </TabsContent>

                  {/* YouTube Upload */}
                  <TabsContent value="youtube" className="space-y-4">
                    <div>
                      <Label htmlFor="youtube-url">YouTube Video URL</Label>
                      <Input
                        id="youtube-url"
                        type="url"
                        placeholder="https://www.youtube.com/watch?v=..."
                        value={youtubeUrl}
                        onChange={(e) => setYoutubeUrl(e.target.value)}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        We'll extract the audio from the YouTube video
                      </p>
                    </div>
                  </TabsContent>
                </Tabs>

                {/* Upload Progress */}
                {isUploading && (
                  <div className="mt-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">
                        Uploading...
                      </span>
                      <span className="text-sm text-gray-600">
                        {uploadProgress}%
                      </span>
                    </div>
                    <Progress value={uploadProgress} />
                  </div>
                )}

                {/* Upload Complete */}
                {uploadComplete && (
                  <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="font-medium text-green-900">
                        Upload Complete!
                      </span>
                    </div>
                    <p className="text-sm text-green-700 mt-1">
                      Redirecting to processing page...
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Metadata Sidebar */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Call Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="customer-name">Customer Name</Label>
                  <Input
                    id="customer-name"
                    placeholder="John Doe"
                    value={callMetadata.customerName}
                    onChange={(e) => setCallMetadata(prev => ({
                      ...prev,
                      customerName: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <Label htmlFor="customer-company">Company</Label>
                  <Input
                    id="customer-company"
                    placeholder="Acme Corp"
                    value={callMetadata.customerCompany}
                    onChange={(e) => setCallMetadata(prev => ({
                      ...prev,
                      customerCompany: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <Label htmlFor="call-type">Call Type</Label>
                  <Select
                    value={callMetadata.callType}
                    onValueChange={(value) => setCallMetadata(prev => ({
                      ...prev,
                      callType: value
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="inbound">Inbound</SelectItem>
                      <SelectItem value="outbound">Outbound</SelectItem>
                      <SelectItem value="follow-up">Follow-up</SelectItem>
                      <SelectItem value="demo">Demo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="expected-duration">Expected Duration</Label>
                  <Input
                    id="expected-duration"
                    placeholder="30 minutes"
                    value={callMetadata.expectedDuration}
                    onChange={(e) => setCallMetadata(prev => ({
                      ...prev,
                      expectedDuration: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    placeholder="Additional context about this call..."
                    rows={3}
                    value={callMetadata.notes}
                    onChange={(e) => setCallMetadata(prev => ({
                      ...prev,
                      notes: e.target.value
                    }))}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Processing Info */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <span>What Happens Next?</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                    <div>
                      <span className="font-medium">Speech-to-Text</span>
                      <p className="text-gray-600">Convert audio to text with speaker identification</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                    <div>
                      <span className="font-medium">Audio Analysis</span>
                      <p className="text-gray-600">Analyze tone, emotions, and speech patterns</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                    <div>
                      <span className="font-medium">AI Analysis</span>
                      <p className="text-gray-600">Identify sales techniques and insights</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                    <div>
                      <span className="font-medium">Recommendations</span>
                      <p className="text-gray-600">Generate personalized improvement suggestions</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Estimated time:</strong> 3-5 minutes for a 30-minute call
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-center mt-6">
          <Button
            type="submit"
            size="lg"
            disabled={isUploading || uploadComplete}
            className="px-8"
          >
            {isUploading ? (
              <>
                <Clock className="w-4 h-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : uploadComplete ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Complete
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Start Analysis
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Custom Alert */}
      <CustomAlert
        open={alertOpen}
        onOpenChange={setAlertOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        confirmText="OK"
      />
    </div>
  )
}