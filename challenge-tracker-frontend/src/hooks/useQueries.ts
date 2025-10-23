import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { 
  Challenge, 
  ChallengeWithSocial,
  Membership, 
  ProgressEntry, 
  LeaderboardResponse,
  CreateChallengeRequest,
  LogProgressRequest,
  JoinChallengeRequest,
  UpdateProgressRequest,
  Comment,
  Like,
  CreateCommentRequest,
  UpdateCommentRequest
} from '../types/index';

// Query Keys
export const queryKeys = {
  challenges: ['challenges'] as const,
  publicChallenges: ['public-challenges'] as const,
  challenge: (id: string | number) => ['challenges', id] as const,
  challengeWithSocial: (id: string | number) => ['challenges', id, 'social'] as const,
  memberships: ['memberships'] as const,
  leaderboard: (challengeId: string | number) => ['leaderboard', challengeId] as const,
  progress: (challengeId: string | number) => ['progress', challengeId] as const,
  comments: (challengeId: string | number) => ['comments', challengeId] as const,
  likes: (challengeId: string | number) => ['likes', challengeId] as const,
  dashboardStats: ['dashboard-stats'] as const,
} as const;

// Challenge Queries
export function useChallenges() {
  return useQuery({
    queryKey: queryKeys.challenges,
    queryFn: async (): Promise<Challenge[]> => {
      try {
        const response = await api.get('/challenges');
        return response.data;
      } catch {
        // Return empty array if backend is not available - start fresh
        console.log('Starting with empty challenges list - clearing all data');
        // Clear any cached data
        localStorage.removeItem('challengesCache');
        localStorage.removeItem('progressCache');
        return [];
      }
    },
  });
}

export function useChallenge(id: string | number) {
  return useQuery({
    queryKey: queryKeys.challenge(id),
    queryFn: async (): Promise<Challenge> => {
      const response = await api.get(`/challenges/${id}`);
      const challenge = response.data;

      return {
        ...challenge,
        likes: [], // Empty likes array
        comments: [] // Empty comments array
      };
    },
    enabled: !!id,
  });
}

// Public Challenges Query (clean version)
export function usePublicChallenges() {
  return useQuery({
    queryKey: queryKeys.publicChallenges,
    queryFn: async (): Promise<ChallengeWithSocial[]> => {
      try {
        const response = await api.get('/challenges');
        const challenges = Array.isArray(response.data) ? response.data : (response.data?.challenges || []);
        
        // Filter for public challenges with clean data
        return challenges
          .filter((challenge: Challenge) => challenge.visibility === 'Public')
          .map((challenge: Challenge) => ({
            ...challenge,
            likes: [], // Empty likes array
            comments: [], // Empty comments array
            likeCount: 0,
            commentCount: 0,
            isLikedByCurrentUser: false
          }));
      } catch {
        // Return empty array if backend is not available - start fresh
        console.log('Starting with empty public challenges list');
        return [];
      }
    },
  });
}

// Challenge with Social Data Query (temporary fallback)
export function useChallengeWithSocial(id: string | number) {
  return useQuery({
    queryKey: queryKeys.challengeWithSocial(id),
    queryFn: async (): Promise<ChallengeWithSocial> => {
      // Temporary: Use existing challenge endpoint and add mock social data
      // TODO: Replace with dedicated /challenges/{id}/social endpoint when backend is ready
      const response = await api.get(`/challenges/${id}`);
      const challenge = response.data;
      
      return {
        ...challenge,
        likes: [], // Mock empty likes array
        comments: [], // Mock empty comments array
        likeCount: 0, // Mock like count
        commentCount: 0, // Mock comment count
        isLikedByCurrentUser: false // Mock like status
      };
    },
    enabled: !!id,
  });
}

// Membership Queries
export function useMemberships() {
  return useQuery({
    queryKey: queryKeys.memberships,
    queryFn: async (): Promise<Membership[]> => {
      const response = await api.get('/memberships/my');
      return response.data;
    },
  });
}

// Leaderboard Queries
export function useLeaderboard(challengeId: string | number) {
  return useQuery({
    queryKey: queryKeys.leaderboard(challengeId),
    queryFn: async (): Promise<LeaderboardResponse> => {
      const response = await api.get(`/leaderboards/challenges/${challengeId}`);
      return response.data;
    },
    enabled: !!challengeId,
  });
}

// Progress Queries
export function useProgress(challengeId: string | number) {
  return useQuery({
    queryKey: queryKeys.progress(challengeId),
    queryFn: async (): Promise<ProgressEntry[]> => {
      const response = await api.get(`/progress-entries/challenges/${challengeId}`);
      return response.data;
    },
    enabled: !!challengeId,
  });
}

// Dashboard Stats Query
export function useDashboardStats() {
  return useQuery({
    queryKey: queryKeys.dashboardStats,
    queryFn: async () => {
      const [challengesResponse, membershipsResponse] = await Promise.all([
        api.get('/challenges'),
        api.get('/memberships/my')
      ]);
      
      // Handle paginated response from challenges endpoint
      const challengesData = challengesResponse.data;
      
      const challenges = Array.isArray(challengesData) 
        ? challengesData 
        : (challengesData?.challenges || []);
        
      const memberships = Array.isArray(membershipsResponse.data) 
        ? membershipsResponse.data 
        : [];
      
      return {
        challenges: challenges as Challenge[],
        memberships: memberships as Membership[]
      };
    },
  });
}

// Challenge Mutations
export function useCreateChallenge() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: CreateChallengeRequest): Promise<Challenge> => {
      const response = await api.post('/challenges', data);
      return response.data;
    },
    onSuccess: (newChallenge) => {
      // Invalidate and refetch challenges list
      queryClient.invalidateQueries({ queryKey: queryKeys.challenges });
      // Invalidate dashboard stats
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardStats });
      // Add the new challenge to cache
      queryClient.setQueryData(queryKeys.challenge(newChallenge.id), newChallenge);
    },
  });
}

export function useUpdateChallenge(challengeId: string | number) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: Partial<CreateChallengeRequest>): Promise<Challenge> => {
      const response = await api.put(`/challenges/${challengeId}`, data);
      return response.data;
    },
    onSuccess: (updatedChallenge) => {
      // Update the specific challenge in cache
      queryClient.setQueryData(queryKeys.challenge(challengeId), updatedChallenge);
      // Invalidate challenges list to reflect changes
      queryClient.invalidateQueries({ queryKey: queryKeys.challenges });
      // Invalidate dashboard stats
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardStats });
    },
  });
}

export function useDeleteChallenge() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (challengeId: string | number): Promise<void> => {
      await api.delete(`/challenges/${challengeId}`);
    },
    onSuccess: (_, challengeId) => {
      // Remove from challenges list
      queryClient.invalidateQueries({ queryKey: queryKeys.challenges });
      // Remove specific challenge from cache
      queryClient.removeQueries({ queryKey: queryKeys.challenge(challengeId) });
      // Invalidate related data
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardStats });
      queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard(challengeId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.progress(challengeId) });
    },
  });
}

// Membership Mutations
export function useJoinChallenge() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: JoinChallengeRequest): Promise<Membership> => {
      const response = await api.post('/memberships', data);
      return response.data;
    },
    onSuccess: (newMembership) => {
      // Invalidate memberships list
      queryClient.invalidateQueries({ queryKey: queryKeys.memberships });
      // Invalidate the specific challenge to update member count
      queryClient.invalidateQueries({ queryKey: queryKeys.challenge(newMembership.challengeId) });
      // Invalidate dashboard stats
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardStats });
      // Invalidate leaderboard to show new member
      queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard(newMembership.challengeId) });
    },
  });
}

export function useLeaveChallenge() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (membershipId: number): Promise<void> => {
      await api.delete(`/memberships/${membershipId}`);
    },
    onSuccess: () => {
      // Invalidate all related queries
      queryClient.invalidateQueries({ queryKey: queryKeys.memberships });
      queryClient.invalidateQueries({ queryKey: queryKeys.challenges });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardStats });
      // Note: We don't know the challengeId here, so we invalidate all leaderboards
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    },
  });
}

// Progress Mutations
export function useLogProgress() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: LogProgressRequest): Promise<ProgressEntry> => {
      const response = await api.post('/progress-entries', data);
      return response.data;
    },
    onSuccess: (newProgress) => {
      // Invalidate progress for this challenge
      queryClient.invalidateQueries({ queryKey: queryKeys.progress(newProgress.challengeId) });
      // Invalidate the specific challenge to update progress entries
      queryClient.invalidateQueries({ queryKey: queryKeys.challenge(newProgress.challengeId) });
      // Invalidate leaderboard to reflect new progress
      queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard(newProgress.challengeId) });
      // Invalidate dashboard stats
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardStats });
      
      // Optimistically update challenge cache with new progress entry
      queryClient.setQueryData(queryKeys.challenge(newProgress.challengeId), (oldData: Challenge | undefined) => {
        if (!oldData) return oldData;
        
        const existingEntries = oldData.progressEntries || [];
        return {
          ...oldData,
          progressEntries: [...existingEntries, newProgress]
        };
      });
    },
  });
}

export function useUpdateProgress(progressId: number) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: UpdateProgressRequest): Promise<ProgressEntry> => {
      const response = await api.patch(`/progress-entries/${progressId}`, data);
      return response.data;
    },
    onSuccess: (updatedProgress) => {
      // Invalidate progress for this challenge
      queryClient.invalidateQueries({ queryKey: queryKeys.progress(updatedProgress.challengeId) });
      // Invalidate leaderboard to reflect updated progress
      queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard(updatedProgress.challengeId) });
      // Invalidate dashboard stats
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardStats });
    },
  });
}

export function useDeleteProgress() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (progressId: number): Promise<void> => {
      await api.delete(`/progress-entries/${progressId}`);
    },
    onSuccess: () => {
      // Invalidate all progress and leaderboard queries
      queryClient.invalidateQueries({ queryKey: ['progress'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardStats });
    },
  });
}

// Utility hook to prefetch data
export function usePrefetchChallenge() {
  const queryClient = useQueryClient();
  
  return (challengeId: string | number) => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.challenge(challengeId),
      queryFn: async () => {
        const response = await api.get(`/challenges/${challengeId}`);
        return response.data;
      },
      staleTime: 5 * 60 * 1000, // 5 minutes
    });
  };
}

// Comments and Likes Queries (temporary mock implementations)
export function useComments(challengeId: string | number) {
  return useQuery({
    queryKey: queryKeys.comments(challengeId),
    queryFn: async (): Promise<Comment[]> => {
      // Temporary: Return mock comments
      // TODO: Replace with real API call when backend is ready
      return [];
    },
    enabled: !!challengeId,
  });
}

export function useLikes(challengeId: string | number) {
  return useQuery({
    queryKey: queryKeys.likes(challengeId),
    queryFn: async (): Promise<Like[]> => {
      // Return empty array - start fresh with no likes
      return [];
    },
    enabled: !!challengeId,
  });
}

// Social Interaction Mutations (temporary mock implementations)
export function useCreateComment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: CreateCommentRequest): Promise<Comment> => {
      // Temporary: Mock comment creation
      // TODO: Replace with real API call when backend is ready
      console.log('Mock: Creating comment:', data);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Return mock comment
      return {
        id: Date.now(),
        userId: 1,
        challengeId: data.challengeId,
        content: data.content,
        createdAt: new Date().toISOString(),
        user: {
          id: 1,
          displayName: 'Current User',
          email: 'user@example.com'
        },
        canEdit: true
      };
    },
    onMutate: async (data) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.publicChallenges });
      
      // Snapshot the previous value
      const previousData = queryClient.getQueryData<ChallengeWithSocial[]>(queryKeys.publicChallenges);
      
      // Optimistically update the cache
      if (previousData) {
        const newComment: Comment = {
          id: Date.now(),
          userId: 1,
          challengeId: data.challengeId,
          content: data.content,
          createdAt: new Date().toISOString(),
          user: {
            id: 1,
            displayName: 'Current User',
            email: 'user@example.com'
          },
          canEdit: true
        };

        const updatedData = previousData.map(challenge => {
          if (challenge.id === data.challengeId) {
            return {
              ...challenge,
              comments: [...challenge.comments, newComment],
              commentCount: challenge.commentCount + 1
            };
          }
          return challenge;
        });
        
        queryClient.setQueryData(queryKeys.publicChallenges, updatedData);
      }
      
      // Return context for rollback
      return { previousData };
    },
    onError: (err, _data, context) => {
      // Rollback on error
      console.error('Error creating comment:', err);
      if (context?.previousData) {
        queryClient.setQueryData(queryKeys.publicChallenges, context.previousData);
      }
    },
    onSuccess: (newComment) => {
      // Show success message
      console.log('Comment created successfully (mock):', newComment);
    },
  });
}

export function useUpdateComment(commentId: number) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: UpdateCommentRequest): Promise<Comment> => {
      // Temporary: Mock comment update
      // TODO: Replace with real API call when backend is ready
      console.log('Mock: Updating comment:', commentId, data);
      
      await new Promise(resolve => setTimeout(resolve, 300));
      
      return {
        id: commentId,
        userId: 1,
        challengeId: 1,
        content: data.content,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        user: {
          id: 1,
          displayName: 'Current User',
          email: 'user@example.com'
        },
        canEdit: true
      };
    },
    onSuccess: (updatedComment) => {
      console.log('Comment updated successfully (mock):', updatedComment);
      queryClient.invalidateQueries({ queryKey: queryKeys.comments(updatedComment.challengeId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.challengeWithSocial(updatedComment.challengeId) });
    },
  });
}

export function useDeleteComment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ commentId }: { commentId: number; challengeId: number }): Promise<void> => {
      // Temporary: Mock comment deletion
      // TODO: Replace with real API call when backend is ready
      console.log('Mock: Deleting comment:', commentId);
      
      await new Promise(resolve => setTimeout(resolve, 300));
    },
    onSuccess: (_, { challengeId }) => {
      console.log('Comment deleted successfully (mock)');
      queryClient.invalidateQueries({ queryKey: queryKeys.comments(challengeId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.challengeWithSocial(challengeId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.publicChallenges });
    },
  });
}

export function useToggleLike() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (challengeId: number): Promise<{ liked: boolean; like?: Like }> => {
      // Temporary: Mock like toggle
      // TODO: Replace with real API call when backend is ready
      console.log('Mock: Toggling like for challenge:', challengeId);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Get current challenge data to determine if it's currently liked
      const currentData = queryClient.getQueryData<ChallengeWithSocial[]>(queryKeys.publicChallenges);
      const challenge = currentData?.find(c => c.id === challengeId);
      const isCurrentlyLiked = challenge?.isLikedByCurrentUser || false;
      const newLikedState = !isCurrentlyLiked;
      
      // Return mock toggle result
      return {
        liked: newLikedState,
        like: newLikedState ? {
          id: Date.now(),
          userId: 1,
          challengeId: challengeId,
          createdAt: new Date().toISOString(),
          user: {
            id: 1,
            displayName: 'Current User',
            email: 'user@example.com'
          }
        } : undefined
      };
    },
    onMutate: async (challengeId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.publicChallenges });
      
      // Snapshot the previous value
      const previousData = queryClient.getQueryData<ChallengeWithSocial[]>(queryKeys.publicChallenges);
      
      // Optimistically update the cache
      if (previousData) {
        const updatedData = previousData.map(challenge => {
          if (challenge.id === challengeId) {
            const newLikedState = !challenge.isLikedByCurrentUser;
            return {
              ...challenge,
              isLikedByCurrentUser: newLikedState,
              likeCount: newLikedState ? challenge.likeCount + 1 : Math.max(0, challenge.likeCount - 1)
            };
          }
          return challenge;
        });
        
        queryClient.setQueryData(queryKeys.publicChallenges, updatedData);
      }
      
      // Return context for rollback
      return { previousData };
    },
    onError: (err, _challengeId, context) => {
      // Rollback on error
      console.error('Error toggling like:', err);
      if (context?.previousData) {
        queryClient.setQueryData(queryKeys.publicChallenges, context.previousData);
      }
    },
    onSuccess: (result) => {
      // Show success message
      console.log(`Challenge ${result.liked ? 'liked' : 'unliked'} successfully (mock)`);
    },
  });
}

// Hook to invalidate all queries (useful for logout)
export function useInvalidateAllQueries() {
  const queryClient = useQueryClient();
  
  return () => {
    queryClient.invalidateQueries();
  };
}