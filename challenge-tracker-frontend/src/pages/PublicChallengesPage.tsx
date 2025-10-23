import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import ProgressBar from '../components/ui/ProgressBar';
import ChallengeImage from '../components/ui/ChallengeImage';
import ChallengeIconSVG from '../components/ui/ChallengeIconSVG';
import { usePublicChallenges, useToggleLike, useCreateComment } from '../hooks/useQueries';
import { canShowProgress, calculateChallengeProgress } from '../lib/progressUtils';
import type { ChallengeWithSocial, Comment } from '../types';

// Helper function to format date
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

// Helper function to get challenge status with styling
const getChallengeStatus = (challenge: ChallengeWithSocial) => {
  const now = new Date();
  const startDate = new Date(challenge.startDate);
  const endDate = new Date(challenge.endDate);
  
  // Check if goal has been achieved for progress-based challenges
  if (canShowProgress(challenge)) {
    const currentProgress = calculateChallengeProgress(challenge.progressEntries || [], challenge);
    const goalAmount = challenge.goalAmount || 0;
    
    if (currentProgress >= goalAmount && goalAmount > 0) {
      return { text: 'Completed', color: 'text-success-600', bg: 'bg-success-100', dot: 'bg-success-500' };
    }
  }
  
  if (startDate > now) return { text: 'Upcoming', color: 'text-blue-600', bg: 'bg-blue-100', dot: 'bg-blue-500' };
  if (endDate < now) return { text: 'Completed', color: 'text-gray-600', bg: 'bg-gray-100', dot: 'bg-gray-500' };
  return { text: 'Active', color: 'text-green-600', bg: 'bg-green-100', dot: 'bg-green-500' };
};

// Comment component for individual comments
function CommentItem({ comment }: { comment: Comment }) {
  return (
    <div className="flex space-x-3 py-3">
      <div className="flex-shrink-0">
        <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-orange-600 rounded-full flex items-center justify-center">
          <span className="text-white text-sm font-medium">
            {comment.user.displayName.charAt(0).toUpperCase()}
          </span>
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-gray-900">{comment.user.displayName}</div>
        <div className="text-sm text-gray-700 mt-1">{comment.content}</div>
        <div className="text-xs text-gray-500 mt-1">
          {formatDate(comment.createdAt)}
        </div>
      </div>
    </div>
  );
}

// Challenge card component with social features
function ChallengeCard({ challenge }: { challenge: ChallengeWithSocial }) {
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  
  const toggleLike = useToggleLike();
  const createComment = useCreateComment();
  
  const status = getChallengeStatus(challenge);
  
  const handleLike = () => {
    toggleLike.mutate(challenge.id);
  };
  
  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (newComment.trim()) {
      createComment.mutate({
        challengeId: challenge.id,
        content: newComment.trim()
      });
      setNewComment('');
    }
  };
  
  return (
    <Card className="overflow-hidden hover:shadow-xl transition-all duration-300 group">
      {/* Challenge Image Header */}
      <div className="relative">
        <ChallengeImage
          title={challenge.title}
          description={challenge.description}
          className="h-48 w-full"
          width={600}
          height={300}
          showAttribution={false}
          objectFit="cover"
          showOverlay={false}
        />
        
        {/* Status Badge Overlay */}
        <div className="absolute top-3 left-3 flex gap-2">
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-white/90 backdrop-blur-sm ${status.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full mr-2 ${status.dot}`}></span>
            {status.text}
          </span>
        </div>

        {/* Member Count Badge */}
        <div className="absolute top-3 right-3 bg-black/20 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">
          {challenge.memberCount} member{challenge.memberCount !== 1 ? 's' : ''}
        </div>

        {/* Quick Action Button Overlay */}
        <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <Link to={`/challenges/${challenge.id}`}>
            <Button size="sm" className="bg-white/90 text-gray-900 hover:bg-white backdrop-blur-sm">
              View Details →
            </Button>
          </Link>
        </div>
      </div>

      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <ChallengeIconSVG 
                title={challenge.title} 
                description={challenge.description} 
                size={20}
                showBackground={true}
                className="flex-shrink-0"
              />
              <Link 
                to={`/challenges/${challenge.id}`}
                className="text-xl font-semibold text-gray-900 hover:text-primary-600 transition-colors line-clamp-1"
              >
                {challenge.title}
              </Link>
            </div>
            <div className="text-sm text-gray-600">
              by {challenge.owner?.displayName || challenge.owner?.email || 'Anonymous User'}
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardBody className="pt-0">
        <p className="text-gray-700 mb-4 line-clamp-3">{challenge.description}</p>
        
        {/* Progress Bar for challenges with goals */}
        {canShowProgress(challenge) && (
          <div className="mb-4">
            <ProgressBar
              challenge={challenge}
              showNumbers={true}
              showPercentage={true}
              size="sm"
              color={status.text === 'Goal Achieved' ? 'success' : 'primary'}
            />
          </div>
        )}
        
        <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
          <div className="flex items-center gap-1">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
            </svg>
            <span>{formatDate(challenge.startDate)} - {formatDate(challenge.endDate)}</span>
          </div>
        </div>
        
        {/* Social interaction buttons */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <button
              onClick={handleLike}
              disabled={toggleLike.isPending}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                challenge.isLikedByCurrentUser 
                  ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200' 
                  : 'bg-white/80 text-gray-600 hover:bg-orange-50/80 border border-orange-200/50 backdrop-blur-sm'
              }`}
            >
              <svg className={`w-4 h-4 ${challenge.isLikedByCurrentUser ? 'text-red-500' : ''}`} fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
              </svg>
              <span>{challenge.likeCount}</span>
            </button>
            
            <button
              onClick={() => setShowComments(!showComments)}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 border ${
                showComments
                  ? 'bg-primary-50 text-primary-600 border-primary-200'
                  : 'bg-white/80 text-gray-600 hover:bg-orange-50/80 border-orange-200/50 backdrop-blur-sm'
              }`}
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21 6h-2v9H6v2c0 .55.45 1 1 1h11l4 4V7c0-.55-.45-1-1-1zm-4 6V3c0-.55-.45-1-1-1H3c-.55 0-1 .45-1 1v14l4-4h11c.55 0 1-.45 1-1z"/>
              </svg>
              <span>{challenge.commentCount}</span>
            </button>
          </div>
          
          <Link
            to={`/challenges/${challenge.id}`}
            className="sm:hidden" // Hide on larger screens since we have the overlay button
          >
            <Button variant="outline" size="sm">
              View Details
            </Button>
          </Link>
        </div>
        
        {/* Comments section */}
        {showComments && (
          <div className="mt-4 space-y-2">
            {challenge.comments.length > 0 ? (
              <div className="max-h-64 overflow-y-auto">
                {challenge.comments.slice(-3).map((comment) => (
                  <CommentItem key={comment.id} comment={comment} />
                ))}
                {challenge.comments.length > 3 && (
                  <div className="text-center py-2">
                    <Link 
                      to={`/challenges/${challenge.id}`}
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      View all {challenge.comments.length} comments
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-500 text-sm py-2">No comments yet</p>
            )}
            
            {/* Add comment form */}
            <form onSubmit={handleSubmitComment} className="flex space-x-2 mt-3">
              <Input
                type="text"
                placeholder="Add a comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="flex-1"
              />
              <Button 
                type="submit" 
                size="sm"
                disabled={!newComment.trim() || createComment.isPending}
              >
                {createComment.isPending ? 'Posting...' : 'Post'}
              </Button>
            </form>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

export default function PublicChallengesPage() {
  const { data: challenges = [], isLoading, error } = usePublicChallenges();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'upcoming' | 'completed'>('all');
  
  // Filter challenges based on search term and status
  const filteredChallenges = challenges.filter(challenge => {
    const matchesSearch = challenge.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         challenge.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         challenge.owner.displayName.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (statusFilter === 'all') return matchesSearch;
    
    const status = getChallengeStatus(challenge).text.toLowerCase();
    return matchesSearch && status === statusFilter;
  });

  return (
    <div className="min-h-screen">
      <Navigation />
      
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-yellow-50/70 to-orange-50/70 rounded-2xl p-8 border border-orange-100/50 backdrop-blur-sm">
            <div className="flex items-center space-x-4 mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg">
                <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Public Challenges</h1>
                <p className="text-lg text-gray-600 mt-1">
                  Discover and join challenges created by the community
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-6 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                </svg>
                <span>Like challenges you find inspiring</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-purple-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                </svg>
                <span>Comment and engage with fellow challengers</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>Join public challenges and track your progress</span>
              </div>
            </div>
          </div>
        </div>
        
        {/* Filters and Search */}
        <div className="mb-8 bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="space-y-4 sm:space-y-0 sm:flex sm:items-center sm:space-x-4">
            <div className="flex-1">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                  </svg>
                </div>
                <Input
                  type="text"
                  placeholder="Search challenges, descriptions, or creators..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10"
                />
              </div>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {(['all', 'active', 'upcoming', 'completed'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setStatusFilter(filter)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 border ${
                    statusFilter === filter
                      ? 'bg-primary-50 text-primary-700 border-primary-200 shadow-sm'
                      : 'bg-white/90 text-gray-600 hover:bg-orange-50/80 border-orange-200/50 backdrop-blur-sm'
                  }`}
                >
                  {filter.charAt(0).toUpperCase() + filter.slice(1)}
                  {filter !== 'all' && (
                    <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                      statusFilter === filter
                        ? 'bg-primary-100 text-primary-600'
                        : 'bg-gray-100 text-gray-500'
                    }`}>
                      {challenges.filter(c => getChallengeStatus(c).text.toLowerCase() === filter).length}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        {/* Content */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading public challenges...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-600 mb-4">Failed to load challenges</p>
            <Button onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </div>
        ) : filteredChallenges.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gradient-to-br from-amber-300 to-orange-400 rounded-full mx-auto flex items-center justify-center mb-4 shadow-lg">
              <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {challenges.length === 0 ? 'No public challenges yet' : 'No challenges match your filters'}
            </h3>
            <p className="text-gray-600 mb-4">
              {challenges.length === 0 
                ? 'Be the first to create a public challenge for the community!'
                : 'Try adjusting your search terms or filters.'
              }
            </p>
            {challenges.length === 0 && (
              <Link to="/challenges/create">
                <Button>
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                  </svg>
                  Create Your First Public Challenge
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Results info */}
            <div className="text-sm text-gray-600">
              Showing {filteredChallenges.length} of {challenges.length} challenges
            </div>
            
            {/* Challenge cards */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredChallenges.map((challenge) => (
                <ChallengeCard key={challenge.id} challenge={challenge} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}