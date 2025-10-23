import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import ProgressBar from '../components/ui/ProgressBar';
import ChallengeImage from '../components/ui/ChallengeImage';
import { useAuth } from '../hooks/useAuth';
import { 
  useChallenge, 
  useLeaderboard, 
  useProgress, 
  useMemberships,
  useJoinChallenge,
  useLeaveChallenge,
  useLogProgress
} from '../hooks/useQueries';
import { canShowProgress, calculateChallengeProgress } from '../lib/progressUtils';
import { api } from '../lib/api';
import type { ApiError, ProgressEntry } from '../types/index';


interface ProgressFormData {
  amount: string;
  note: string;
}

interface EditingProgress {
  id: number;
  amount: string;
  note: string;
}

const ChallengeDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  // React Query hooks
  const { data: challenge, isLoading: challengeLoading, error: challengeError } = useChallenge(id || '');
  const { data: leaderboardData } = useLeaderboard(id || '');
  const { data: recentProgress } = useProgress(id || '');
  const { data: memberships } = useMemberships();
  
  // Form state
  const [progressForm, setProgressForm] = useState<ProgressFormData>({ amount: '', note: '' });
  const [showProgressForm, setShowProgressForm] = useState(false);
  const [progressError, setProgressError] = useState<string>('');
  const [progressSuccess, setProgressSuccess] = useState<string>('');
  const [editingProgress, setEditingProgress] = useState<EditingProgress | null>(null);
  
  // Mutations
  const joinChallengeMutation = useJoinChallenge();
  const leaveChallengeMutation = useLeaveChallenge();
  const logProgressMutation = useLogProgress();
  // Note: We'll create the update mutation when needed to avoid conditional hook calls

  // Derived state
  const loading = challengeLoading;
  const error = challengeError;
  const leaderboard = leaderboardData?.entries || [];
  const userMembership = memberships?.find(m => m.challengeId === parseInt(id || '0') && m.userId === user?.id) || null;

  const handleJoinChallenge = async () => {
    if (!id || !user) return;
    
    try {
      await joinChallengeMutation.mutateAsync({ challengeId: parseInt(id) });
    } catch (err) {
      console.error('Failed to join challenge:', err);
    }
  };

  const handleLeaveChallenge = async () => {
    if (!userMembership) return;
    
    try {
      await leaveChallengeMutation.mutateAsync(userMembership.id);
    } catch (err) {
      console.error('Failed to leave challenge:', err);
    }
  };

  const handleProgressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !progressForm.amount) return;
    
    // Clear previous messages
    setProgressError('');
    setProgressSuccess('');
    
    try {
      await logProgressMutation.mutateAsync({
        challengeId: parseInt(id),
        amount: parseFloat(progressForm.amount),
        note: progressForm.note || undefined
      });
      
      setProgressForm({ amount: '', note: '' });
      setShowProgressForm(false);
      setProgressSuccess('Progress logged successfully! 🎉');
      
      // Clear success message after 3 seconds
      setTimeout(() => setProgressSuccess(''), 3000);
    } catch (err: unknown) {
      console.error('Failed to log progress:', err);
      
      // Handle specific error cases
      const error = err as ApiError;
      if (error.status === 409) {
        if (error.detail?.includes('one progress entry per day')) {
          // Check if user has progress today that could be updated
          const today = new Date().toDateString();
          const todayProgress = recentProgress?.find(p => 
            new Date(p.loggedAt).toDateString() === today && p.canEdit
          );
          
          if (todayProgress) {
            setProgressError(`You already logged progress today (${todayProgress.amount}). You can update your existing entry instead of creating a new one.`);
          } else {
            setProgressError('You can only log one progress entry per day for this challenge. Try updating your existing entry or wait until tomorrow.');
          }
        } else {
          setProgressError('This entry conflicts with an existing record. Please check your previous entries.');
        }
      } else if (error.status === 400) {
        setProgressError('Invalid progress data. Please check your amount and try again.');
      } else if (error.status === 401) {
        setProgressError('You are not authorized to log progress for this challenge.');
      } else if (error.status === 404) {
        setProgressError('Challenge not found. Please refresh the page and try again.');
      } else {
        setProgressError(error.detail || error.title || 'Failed to log progress. Please try again.');
      }
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const handleEditProgress = (progress: ProgressEntry) => {
    setEditingProgress({
      id: progress.id,
      amount: progress.amount.toString(),
      note: progress.note || ''
    });
    setShowProgressForm(false); // Close add form if open
    setProgressError('');
    setProgressSuccess('');
  };

  const handleUpdateProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProgress || !id) return;
    
    setProgressError('');
    setProgressSuccess('');
    
    try {
      // Use the API directly since we can't call hooks conditionally
      await api.patch(`/progress-entries/${editingProgress.id}`, {
        amount: parseFloat(editingProgress.amount),
        note: editingProgress.note || undefined
      });
      
      // Manually invalidate queries to update the UI
      queryClient.invalidateQueries({ queryKey: ['progress', parseInt(id)] });
      queryClient.invalidateQueries({ queryKey: ['challenges', parseInt(id)] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      
      setEditingProgress(null);
      setProgressSuccess('Progress updated successfully! 🎉');
      
      // Clear success message after 3 seconds
      setTimeout(() => setProgressSuccess(''), 3000);
    } catch (err: unknown) {
      console.error('Failed to update progress:', err);
      const error = err as ApiError;
      setProgressError(error.detail || error.title || 'Failed to update progress. Please try again.');
    }
  };

  const handleCancelEdit = () => {
    setEditingProgress(null);
    setProgressError('');
    setProgressSuccess('');
  };

  const getChallengeStatus = () => {
    if (!challenge) return { text: 'Unknown', color: 'text-gray-600' };
    
    const now = new Date();
    const startDate = new Date(challenge.startDate);
    const endDate = new Date(challenge.endDate);

    // Check if goal has been achieved for progress-based challenges
    if (canShowProgress(challenge)) {
      const currentProgress = calculateChallengeProgress(challenge.progressEntries || [], challenge);
      const goalAmount = challenge.goalAmount || 0;
      
      // Debug logging
      console.log('Challenge Progress Debug:', {
        challengeId: challenge.id,
        currentProgress,
        goalAmount,
        progressType: challenge.progressType,
        progressEntries: challenge.progressEntries,
        isCompleted: currentProgress >= goalAmount && goalAmount > 0
      });
      
      if (currentProgress >= goalAmount && goalAmount > 0) {
        return { text: 'Goal Achieved', color: 'text-success-600' };
      }
    }

    if (startDate > now) return { text: 'Upcoming', color: 'text-blue-600' };
    if (endDate < now) return { text: 'Time Ended', color: 'text-gray-600' };
    return { text: 'Active', color: 'text-green-600' };
  };

  const canJoinChallenge = () => {
    if (!challenge || !user) return false;
    if (challenge.owner?.id === user.id) return false; // Owner can't join
    if (userMembership) return false; // Already joined
    
    const status = getChallengeStatus();
    return status.text === 'Active' || status.text === 'Upcoming';
  };

  const canLogProgress = () => {
    if (!challenge || !user) return false;
    if (!userMembership || userMembership.status !== 'Active') return false;
    
    const status = getChallengeStatus();
    return status.text === 'Active';
  };

  const isOwner = challenge?.isOwner || false;

  if (loading) {
    return (
      <div className="min-h-screen">
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center min-h-64">
            <div className="text-gray-500">Loading challenge details...</div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !challenge) {
    return (
      <div className="min-h-screen">
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="px-4 py-6 sm:px-0">
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <p className="text-red-800">{error?.message || 'Challenge not found'}</p>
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

  const status = getChallengeStatus();

  return (
    <div className="min-h-screen">
      {/* Hero Section with Background Image */}
      <div className="relative">
        <ChallengeImage
          title={challenge.title}
          description={challenge.description}
          className="h-80 w-full"
          width={1400}
          height={500}
          showAttribution={true}
          objectFit="cover"
          showOverlay={true}
        />
        
        {/* Floating Action Buttons */}
        <div className="absolute top-6 right-6 flex gap-2">
          <Link to="/dashboard">
            <Button variant="outline" className="bg-white/90 text-gray-900 hover:bg-white backdrop-blur-sm">
              ← Dashboard
            </Button>
          </Link>
          {isOwner && (
            <Link to={`/challenges/${id}/edit`}>
              <Button className="bg-primary-600/90 hover:bg-primary-600 backdrop-blur-sm">
                Edit Challenge
              </Button>
            </Link>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0 space-y-6">
          {/* Header - Now more compact since we have the hero image */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <h1 className="text-3xl font-bold text-gray-900">{challenge.title}</h1>
                  <span className={`text-sm font-medium px-3 py-1 rounded-full ${status.color} bg-gray-100`}>
                    {status.text}
                  </span>
                  <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                    {challenge.visibility}
                  </span>
                </div>
                
                <p className="text-gray-700 text-lg mb-4">{challenge.description}</p>
                
                {/* Progress Bar for challenges with goals */}
                {canShowProgress(challenge) && (
                  <div className="mb-4">
                    <ProgressBar
                      challenge={challenge}
                      showNumbers={true}
                      showPercentage={true}
                      size="md"
                      color={status.text === 'Goal Achieved' ? 'success' : 'primary'}
                    />
                  </div>
                )}
                
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                    Created by {challenge.owner?.displayName || 'Unknown'}
                  </span>
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                    </svg>
                    {formatDate(challenge.startDate)} - {formatDate(challenge.endDate)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4">
            {canJoinChallenge() && (
              <Button 
                onClick={handleJoinChallenge} 
                loading={joinChallengeMutation.isPending}
                disabled={joinChallengeMutation.isPending}
              >
                Join Challenge
              </Button>
            )}
            
            {userMembership && userMembership.status === 'Active' && !isOwner && (
              <Button 
                onClick={handleLeaveChallenge} 
                variant="danger"
                loading={leaveChallengeMutation.isPending}
                disabled={leaveChallengeMutation.isPending}
              >
                Leave Challenge
              </Button>
            )}
            
            {canLogProgress() && (
              <Button 
                onClick={() => {
                  setShowProgressForm(!showProgressForm);
                  // Clear messages when toggling form
                  if (progressError) setProgressError('');
                  if (progressSuccess) setProgressSuccess('');
                }}
                variant={showProgressForm ? "outline" : "primary"}
                className={showProgressForm ? "" : "bg-primary-600 hover:bg-primary-700 text-white font-medium"}
              >
                {showProgressForm 
                  ? 'Cancel' 
                  : challenge?.progressType === 'Countdown' 
                    ? `🕒 Log Time Spent`
                    : `📊 Add Progress Entry`
                }
              </Button>
            )}
          </div>

          {/* Progress Form */}
          {showProgressForm && (
            <Card>
              <CardHeader className="bg-primary-50 border-b border-primary-200">
                <h3 className="text-lg font-semibold text-primary-900">
                  {challenge?.progressType === 'Countdown' 
                    ? `🕒 Log Time Spent` 
                    : `📊 Add Progress Entry`
                  }
                </h3>
                <p className="text-sm text-primary-700 mt-1">
                  {challenge?.progressType === 'Countdown' 
                    ? `Track time/effort spent on this challenge` 
                    : `Record your progress toward the goal`
                  }
                </p>
              </CardHeader>
              <CardBody>
                {/* Error Message */}
                {progressError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                    <div className="flex">
                      <svg className="w-5 h-5 text-red-400 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm text-red-800">{progressError}</span>
                    </div>
                  </div>
                )}

                {/* Success Message */}
                {progressSuccess && (
                  <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
                    <div className="flex">
                      <svg className="w-5 h-5 text-green-400 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm text-green-800">{progressSuccess}</span>
                    </div>
                  </div>
                )}

                <form onSubmit={handleProgressSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-2">
                      {challenge?.progressType === 'Countdown' 
                        ? `Time/Effort Spent ${challenge?.progressUnit ? `(${challenge.progressUnit})` : ''}`
                        : `Progress Amount ${challenge?.progressUnit ? `(${challenge.progressUnit})` : ''}`
                      } *
                    </label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      value={progressForm.amount}
                      onChange={(e) => {
                        setProgressForm({ ...progressForm, amount: e.target.value });
                        // Clear error when user starts typing
                        if (progressError) setProgressError('');
                      }}
                      placeholder={challenge?.progressType === 'Countdown' 
                        ? `e.g., 2 (hours spent), 1 (day worked)` 
                        : `e.g., 3 (villains defeated), 5 (pages read)`
                      }
                      className="text-lg font-medium"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="note" className="block text-sm font-medium text-gray-700 mb-2">
                      Battle Story/Details (Recommended)
                    </label>
                    <textarea
                      id="note"
                      value={progressForm.note}
                      onChange={(e) => setProgressForm({ ...progressForm, note: e.target.value })}
                      placeholder={challenge?.progressType === 'Countdown' 
                        ? `e.g., "Spent 2 intense hours battling the shadow boss. Used new combo attacks!"` 
                        : `e.g., "Epic fight with 3 street villains! Used stealth tactics for the first time."`
                      }
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 resize-none"
                      rows={3}
                      maxLength={200}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {progressForm.note.length}/200 characters - Share your adventure!
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" loading={logProgressMutation.isPending} disabled={logProgressMutation.isPending}>
                      Log Progress
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => {
                        setShowProgressForm(false);
                        setProgressError('');
                        setProgressSuccess('');
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardBody>
            </Card>
          )}

          {/* Edit Progress Form */}
          {editingProgress && (
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Edit Progress Entry</h3>
              </CardHeader>
              <CardBody>
                {/* Error Message */}
                {progressError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                    <div className="flex">
                      <svg className="w-5 h-5 text-red-400 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm text-red-800">{progressError}</span>
                    </div>
                  </div>
                )}

                {/* Success Message */}
                {progressSuccess && (
                  <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
                    <div className="flex">
                      <svg className="w-5 h-5 text-green-400 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm text-green-800">{progressSuccess}</span>
                    </div>
                  </div>
                )}

                <form onSubmit={handleUpdateProgress} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Amount */}
                    <div>
                      <label htmlFor="editAmount" className="block text-sm font-medium text-gray-700 mb-1">
                        Amount {challenge?.progressUnit && `(${challenge.progressUnit})`}
                      </label>
                      <Input
                        id="editAmount"
                        type="number"
                        step="0.01"
                        value={editingProgress.amount}
                        onChange={(e) => setEditingProgress({ ...editingProgress, amount: e.target.value })}
                        placeholder="Enter amount"
                        required
                      />
                    </div>

                    {/* Note */}
                    <div>
                      <label htmlFor="editNote" className="block text-sm font-medium text-gray-700 mb-1">
                        Note (optional)
                      </label>
                      <Input
                        id="editNote"
                        type="text"
                        value={editingProgress.note}
                        onChange={(e) => setEditingProgress({ ...editingProgress, note: e.target.value })}
                        placeholder="Add a note about your progress"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      type="submit" 
                      loading={false}
                      disabled={!editingProgress.amount}
                    >
                      Update Progress
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={handleCancelEdit}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardBody>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Leaderboard */}
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Leaderboard</h3>
              </CardHeader>
              <CardBody>
                {leaderboard.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No progress logged yet</p>
                ) : (
                  <div className="space-y-3">
                    {leaderboard.map((entry) => (
                      <div 
                        key={entry.userId} 
                        className="flex items-center justify-between p-3 rounded-lg bg-gray-50"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-lg text-gray-600">#{entry.rank}</span>
                          <span className="font-medium">{entry.displayName}</span>
                          {entry.userId === user?.id && (
                            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-primary-600">{entry.totalProgress}</p>
                          {entry.lastEntryDate && (
                            <p className="text-xs text-gray-500">
                              Last: {formatDate(entry.lastEntryDate)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>

            {/* Members */}
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">
                  Members ({challenge.memberCount || 0})
                </h3>
              </CardHeader>
              <CardBody>
                <div className="space-y-3">
                  {/* Show owner first */}
                  <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50">
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{challenge.owner?.displayName || 'Unknown'}</span>
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        Owner
                      </span>
                      {challenge.owner?.id === user?.id && (
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                          You
                        </span>
                      )}
                    </div>
                    <span className="text-sm text-gray-600">Active</span>
                  </div>
                  
                  {/* Show other members from memberships data */}
                  {memberships
                    ?.filter(membership => 
                      membership.challengeId === parseInt(id || '0') && 
                      membership.userId !== challenge.owner?.id
                    )
                    .map((membership) => (
                      <div 
                        key={membership.id} 
                        className="flex items-center justify-between p-3 rounded-lg bg-gray-50"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-medium">{membership.user.displayName}</span>
                          {membership.userId === user?.id && (
                            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          <span className={`text-sm ${
                            membership.status === 'Active' ? 'text-green-600' : 
                            membership.status === 'Pending' ? 'text-yellow-600' : 'text-gray-600'
                          }`}>
                            {membership.status}
                          </span>
                          <p className="text-xs text-gray-500">
                            Joined {formatDate(membership.joinedAt)}
                          </p>
                        </div>
                      </div>
                    ))
                  }
                  
                  {(!memberships || memberships.filter(m => m.challengeId === parseInt(id || '0')).length === 0) && (
                    <p className="text-gray-500 text-center py-4">Only the owner has joined so far</p>
                  )}
                </div>
              </CardBody>
            </Card>
          </div>

          {/* Recent Progress */}
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold">Recent Progress</h3>
            </CardHeader>
            <CardBody>
              {!recentProgress || recentProgress.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No progress logged yet</p>
              ) : (
                <div className="space-y-3">
                  {recentProgress.slice(0, 10).map((progress) => (
                    <div 
                      key={progress.id} 
                      className="flex items-center justify-between p-3 rounded-lg bg-gray-50"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <span className="font-medium">{progress.user.displayName}</span>
                          <span className="font-semibold text-primary-600">+{progress.amount}</span>
                          {progress.userId === user?.id && (
                            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                              You
                            </span>
                          )}
                        </div>
                        {progress.note && (
                          <p className="text-sm text-gray-600 mt-1">{progress.note}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">
                          {formatDateTime(progress.loggedAt)}
                        </p>
                        {progress.canEdit && progress.userId === user?.id && (
                          <button 
                            className="text-xs text-blue-600 hover:text-blue-800"
                            onClick={() => handleEditProgress(progress)}
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ChallengeDetailPage;