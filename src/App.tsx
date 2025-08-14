import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "./lib/auth";
import Login from "./pages/Login";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import TranscriptLab from "./dev/TranscriptLab";

// Check if Supabase is properly configured
const isSupabaseConfigured = import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY;

// Temporary test mode for Lovable
const isTestMode = !isSupabaseConfigured;

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isTestMode) {
      setLoading(false);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (isTestMode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-6">Transcript Lab - Test Mode</h1>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div className="border rounded-lg p-4">
                <h2 className="text-xl font-semibold mb-4">Video List (Test)</h2>
                <div className="space-y-2">
                  <div className="p-3 border rounded hover:bg-gray-50 cursor-pointer">
                    <div className="font-medium">Test Video 1</div>
                    <div className="text-sm text-gray-500">Video ID: Zi_XLOBDo_Y</div>
                  </div>
                  <div className="p-3 border rounded hover:bg-gray-50 cursor-pointer">
                    <div className="font-medium">Test Video 2</div>
                    <div className="text-sm text-gray-500">Video ID: FsG2_ScIYBA</div>
                  </div>
                  <div className="p-3 border rounded hover:bg-gray-50 cursor-pointer">
                    <div className="font-medium">Test Video 3</div>
                    <div className="text-sm text-gray-500">Video ID: -J-0Ze7Hmow</div>
                  </div>
                </div>
              </div>
              
              <div className="border rounded-lg p-4">
                <h2 className="text-xl font-semibold mb-4">Transcript Editor (Test)</h2>
                <div className="space-y-4">
                  <div className="text-sm text-gray-600">
                    <div><b>Video:</b> Zi_XLOBDo_Y</div>
                    <div><b>Lang:</b> en</div>
                    <div><b>Scope:</b> master</div>
                  </div>
                  
                  <textarea 
                    className="w-full h-48 p-3 border rounded"
                    placeholder="This is a test transcript editor. In production, you would see the actual transcript here."
                    defaultValue="This is a sample transcript for testing purposes. The actual functionality requires proper environment variables to be configured."
                  />
                  
                  <div className="flex gap-2">
                    <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
                      Save Override
                    </button>
                    <button className="px-4 py-2 border rounded hover:bg-gray-50">
                      Reload
                    </button>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded">
              <h3 className="font-semibold text-yellow-800 mb-2">Test Mode Active</h3>
              <p className="text-yellow-700 text-sm">
                This is a test interface. To enable full functionality, configure the following environment variables in your hosting platform:
              </p>
              <ul className="mt-2 text-sm text-yellow-700">
                <li>• VITE_SUPABASE_URL</li>
                <li>• VITE_SUPABASE_ANON_KEY</li>
                <li>• VITE_API_URL</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Configuration Error</h1>
          <p className="text-gray-600 mb-4">Supabase environment variables are not configured.</p>
          <div className="bg-gray-100 p-4 rounded text-left text-sm">
            <p className="font-semibold mb-2">Required Environment Variables:</p>
            <ul className="space-y-1">
              <li>• VITE_SUPABASE_URL</li>
              <li>• VITE_SUPABASE_ANON_KEY</li>
              <li>• VITE_API_URL (optional)</li>
            </ul>
          </div>
          <div className="mt-4 p-3 bg-blue-50 rounded">
            <p className="text-sm text-blue-800">
              <strong>Development:</strong> Set these in your .env file<br/>
              <strong>Production:</strong> Configure in your hosting platform
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={session ? <Navigate to="/" replace /> : <Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <div className="max-w-5xl mx-auto">
                <div className="flex justify-between items-center p-4">
                  <h1 className="text-xl font-semibold">Transcript Lab</h1>
                  <button
                    onClick={() => supabase.auth.signOut()}
                    className="px-4 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    Sign Out
                  </button>
                </div>
                <TranscriptLab orgId="543ee13b-2aee-46c0-bfde-c3ec127f6af0" />
              </div>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
// Last updated: Thu Aug 14 12:32:33 EEST 2025
