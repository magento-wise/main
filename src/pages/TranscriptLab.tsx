import { useAuth } from "@/hooks/useAuth";
import { SecurityGuard } from "@/components/security/SecurityGuard";
import TranscriptLab from "@/dev/TranscriptLab";

export default function TranscriptLabPage() {
  const { user } = useAuth();
  
  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
          <p className="text-gray-600">Please log in to access the Transcript Lab.</p>
        </div>
      </div>
    );
  }

  return (
    <SecurityGuard requireCustomer={true} redirectTo="/dashboard">
      <div className="container mx-auto p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Transcript Lab</h1>
          <p className="text-gray-600 mt-2">
            Test and manage video transcripts with overrides. Select a video to view and edit its transcript.
          </p>
        </div>
        
        <TranscriptLab orgId={user.id} />
      </div>
    </SecurityGuard>
  );
}
