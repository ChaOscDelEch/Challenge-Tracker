import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { useChallenge } from '../hooks/useQueries';
import { api } from '../lib/api';
import type { ApiError, UpdateChallengeRequest, ChallengeVisibility } from '../types/index';

interface FormData {
  title: string;
  description: string;
  visibility: ChallengeVisibility;
  startDate: string;
  endDate: string;
}

const EditChallengePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  // React Query hooks
  const { data: challenge, isLoading: challengeLoading, error: challengeError } = useChallenge(id || '');
  
  // Form state
  const [formData, setFormData] = useState<FormData>({
    title: '',
    description: '',
    visibility: 'Public',
    startDate: '',
    endDate: ''
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  // Populate form when challenge data loads
  useEffect(() => {
    if (challenge) {
      setFormData({
        title: challenge.title,
        description: challenge.description,
        visibility: challenge.visibility,
        startDate: challenge.startDate.split('T')[0], // Convert to date input format
        endDate: challenge.endDate.split('T')[0]
      });
    }
  }, [challenge]);

  // Check if user is authorized to edit
  const canEdit = challenge && user && (challenge.owner?.id === user.id || challenge.isOwner);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !challenge) return;
    
    setIsSubmitting(true);
    setError('');
    setSuccess('');
    
    try {
      // Prepare update data - only include changed fields
      const updateData: UpdateChallengeRequest = {};
      
      if (formData.title !== challenge.title) updateData.title = formData.title;
      if (formData.description !== challenge.description) updateData.description = formData.description;
      if (formData.visibility !== challenge.visibility) updateData.visibility = formData.visibility;
      
      // Format dates to ISO strings if changed
      const formStartDate = `${formData.startDate}T00:00:00Z`;
      const formEndDate = `${formData.endDate}T23:59:59Z`;
      
      if (formStartDate !== challenge.startDate) updateData.startDate = formStartDate;
      if (formEndDate !== challenge.endDate) updateData.endDate = formEndDate;
      
      // Only send request if there are changes
      if (Object.keys(updateData).length === 0) {
        setSuccess('No changes detected.');
        return;
      }
      
      await api.patch(`/challenges/${id}`, updateData);
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['challenges', parseInt(id)] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      
      setSuccess('Challenge updated successfully! 🎉');
      
      // Redirect back to challenge page after 2 seconds
      setTimeout(() => {
        navigate(`/challenges/${id}`);
      }, 2000);
      
    } catch (err: unknown) {
      console.error('Failed to update challenge:', err);
      const error = err as ApiError;
      setError(error.detail || error.title || 'Failed to update challenge. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (challengeLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-2xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center min-h-64">
            <div className="text-gray-500">Loading challenge details...</div>
          </div>
        </div>
      </div>
    );
  }

  if (challengeError || !challenge) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-2xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="px-4 py-6 sm:px-0">
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <p className="text-red-800">{challengeError?.message || 'Challenge not found'}</p>
              <div className="mt-4 flex gap-2">
                <Button onClick={() => navigate(-1)} variant="outline">
                  Go Back
                </Button>
                <Button onClick={() => window.location.reload()}>Try Again</Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!canEdit) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-2xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="px-4 py-6 sm:px-0">
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
              <p className="text-yellow-800">You don't have permission to edit this challenge.</p>
              <div className="mt-4 flex gap-2">
                <Link to={`/challenges/${id}`}>
                  <Button variant="outline">Back to Challenge</Button>
                </Link>
                <Link to="/dashboard">
                  <Button>Go to Dashboard</Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Edit Challenge</h1>
                <p className="text-gray-600 mt-1">Make changes to your challenge details</p>
              </div>
              <Link to={`/challenges/${id}`}>
                <Button variant="outline">Cancel</Button>
              </Link>
            </div>
          </div>

          {/* Progress Note */}
          {challenge.progressEntries && challenge.progressEntries.length > 0 && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
              <div className="flex">
                <svg className="w-5 h-5 text-blue-400 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <div>
                  <p className="text-blue-800 font-medium">Progress tracking settings cannot be modified</p>
                  <p className="text-blue-700 text-sm mt-1">
                    Goal amount, progress type, and units are locked once progress has been logged.
                  </p>
                </div>
              </div>
            </div>
          )}

          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold">Challenge Details</h2>
            </CardHeader>
            <CardBody>
              {/* Error Message */}
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <div className="flex">
                    <svg className="w-5 h-5 text-red-400 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <span className="text-sm text-red-800">{error}</span>
                  </div>
                </div>
              )}

              {/* Success Message */}
              {success && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
                  <div className="flex">
                    <svg className="w-5 h-5 text-green-400 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="text-sm text-green-800">{success}</span>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Info */}
                <div className="space-y-4">
                  <div>
                    <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                      Challenge Title *
                    </label>
                    <Input
                      id="title"
                      name="title"
                      type="text"
                      value={formData.title}
                      onChange={handleInputChange}
                      placeholder="Enter challenge title"
                      required
                      maxLength={100}
                    />
                  </div>

                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                      Description *
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      placeholder="Describe your challenge"
                      required
                      rows={4}
                      maxLength={500}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {formData.description.length}/500 characters
                    </p>
                  </div>
                </div>

                {/* Settings */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-900">Settings</h3>

                  <div>
                    <label htmlFor="visibility" className="block text-sm font-medium text-gray-700 mb-2">
                      Visibility *
                    </label>
                    <select
                      id="visibility"
                      name="visibility"
                      value={formData.visibility}
                      onChange={handleInputChange}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                      required
                    >
                      <option value="Public">Public - Anyone can see and join</option>
                      <option value="Private">Private - Only you can see this challenge</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-2">
                        Start Date *
                      </label>
                      <Input
                        id="startDate"
                        name="startDate"
                        type="date"
                        value={formData.startDate}
                        onChange={handleInputChange}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-2">
                        End Date *
                      </label>
                      <Input
                        id="endDate"
                        name="endDate"
                        type="date"
                        value={formData.endDate}
                        onChange={handleInputChange}
                        min={formData.startDate}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Progress Info Display */}
                {challenge.goalAmount && (
                  <div className="bg-gray-50 p-4 rounded-md">
                    <h4 className="font-medium text-gray-900 mb-2">Progress Tracking (Read-only)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Goal:</span> {challenge.goalAmount} {challenge.progressUnit}
                      </div>
                      <div>
                        <span className="text-gray-600">Type:</span> {challenge.progressType}
                      </div>
                      <div>
                        <span className="text-gray-600">Progress Entries:</span> {challenge.progressEntries?.length || 0}
                      </div>
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <div className="flex gap-4">
                  <Button 
                    type="submit" 
                    loading={isSubmitting}
                    disabled={isSubmitting}
                    className="flex-1"
                  >
                    Update Challenge
                  </Button>
                  <Link to={`/challenges/${id}`} className="flex-1">
                    <Button type="button" variant="outline" className="w-full">
                      Cancel
                    </Button>
                  </Link>
                </div>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default EditChallengePage;