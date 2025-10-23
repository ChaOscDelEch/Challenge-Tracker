import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import ProgressBar from '../components/ui/ProgressBar';
import ChallengeImage from '../components/ui/ChallengeImage';
import ChallengeIconSVG from '../components/ui/ChallengeIconSVG';
import Navigation from '../components/Navigation';
import { useAuth } from '../hooks/useAuth';
import { useDashboardStats } from '../hooks/useQueries';
import { canShowProgress, calculateChallengeProgress } from '../lib/progressUtils';
import type { Challenge, Membership } from '../types/index';



interface ChallengeWithStatus extends Challenge {
  membership?: Membership;
  isOwner: boolean;
}

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { data: dashboardData, isLoading: loading, error, refetch: refetchDashboard } = useDashboardStats();

  // Process dashboard data using useMemo for performance
  const { stats, recentChallenges } = useMemo(() => {
    if (!dashboardData || !user) {
      return {
        stats: { activeChallenges: 0, completedChallenges: 0, successRate: 0 },
        recentChallenges: [] as ChallengeWithStatus[]
      };
    }

    const { challenges: allChallenges, memberships: userMemberships } = dashboardData;

    // Ensure data is in the correct format
    const challengesArray = Array.isArray(allChallenges) ? allChallenges : [];
    const membershipsArray = Array.isArray(userMemberships) ? userMemberships : [];

    // Debug logging
    console.log('Dashboard Data Debug:', {
      totalChallenges: challengesArray.length,
      userMemberships: membershipsArray.length,
      userId: user.id,
      challengesWithEndDates: challengesArray.map(c => ({
        id: c.id,
        title: c.title,
        endDate: c.endDate,
        isEnded: new Date(c.endDate) <= new Date(),
        ownerId: c.owner?.id,
        isOwner: c.owner?.id === user.id
      }))
    });

    // Filter challenges user is involved in
    const userChallenges = challengesArray.filter(challenge => 
      challenge.owner?.id === user.id || 
      membershipsArray.some(m => m.challengeId === challenge.id)
    );

    // Add membership and ownership info
    const challengesWithStatus: ChallengeWithStatus[] = userChallenges.map(challenge => ({
      ...challenge,
      membership: membershipsArray.find(m => m.challengeId === challenge.id),
      isOwner: challenge.owner?.id === user.id
    }));

    // Calculate stats
    const now = new Date();
    const activeChallenges = challengesWithStatus.filter(c => 
      new Date(c.endDate) > now && new Date(c.startDate) <= now
    );
    
    // Count completed challenges - either time-based completion OR goal achievement
    const completedChallenges = challengesWithStatus.filter(c => {
      const endDate = new Date(c.endDate);
      const isTimeCompleted = endDate <= now;
      
      // Check if goal has been achieved for progress-based challenges
      let isGoalCompleted = false;
      if (canShowProgress(c) && c.goalAmount && c.goalAmount > 0) {
        const currentProgress = calculateChallengeProgress(c.progressEntries || [], c);
        isGoalCompleted = currentProgress >= c.goalAmount;
      }
      
      return isTimeCompleted || isGoalCompleted;
    });

    // Debug logging for completed challenges
    console.log('Completed Challenges Debug:', {
      now: now.toISOString(),
      completedChallenges: completedChallenges.map(c => ({
        id: c.id,
        title: c.title,
        endDate: c.endDate,
        endDateParsed: new Date(c.endDate).toISOString(),
        isCompleted: new Date(c.endDate) <= now,
        isOwner: c.isOwner,
        membershipStatus: c.membership?.status
      })),
      count: completedChallenges.length
    });

    const successRate = completedChallenges.length > 0 
      ? Math.round((completedChallenges.filter(c => 
          c.membership?.status === 'Active' || c.isOwner
        ).length / completedChallenges.length) * 100)
      : 0;

    const calculatedStats = {
      activeChallenges: activeChallenges.length,
      completedChallenges: completedChallenges.length,
      successRate
    };

    // Sort by most recent and take top 5
    const sortedChallenges = challengesWithStatus
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    return {
      stats: calculatedStats,
      recentChallenges: sortedChallenges
    };
  }, [dashboardData, user]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getChallengeStatus = (challenge: ChallengeWithStatus) => {
    const now = new Date();
    const startDate = new Date(challenge.startDate);
    const endDate = new Date(challenge.endDate);

    // Check if goal has been achieved for progress-based challenges
    if (canShowProgress(challenge)) {
      const currentProgress = calculateChallengeProgress(challenge.progressEntries || [], challenge);
      const goalAmount = challenge.goalAmount || 0;
      
      if (currentProgress >= goalAmount && goalAmount > 0) {
        return { text: 'Goal Achieved', color: 'text-success-600' };
      }
    }

    if (startDate > now) return { text: 'Upcoming', color: 'text-blue-600' };
    if (endDate < now) return { text: 'Time Ended', color: 'text-gray-600' };
    return { text: 'Active', color: 'text-green-600' };
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center min-h-64">
            <div className="flex items-center space-x-2">
              <svg className="animate-spin h-5 w-5 text-blue-600" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span className="text-gray-500">Loading your challenge dashboard...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-gray-600 mt-1">Welcome back, {user?.displayName}!</p>
            </div>
            <Link to="/challenges/create">
              <Button>Create Challenge</Button>
            </Link>
          </div>

          {error && (
            <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
              <div className="flex items-start space-x-3">
                <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
                <div className="flex-1">
                  <p className="text-blue-800 font-medium">Welcome to Challenge Tracker!</p>
                  <p className="text-blue-700 text-sm mt-1">
                    {dashboardData ? 
                      "You haven't joined any challenges yet. Start by creating your first challenge!" :
                      "Loading your dashboard data..."
                    }
                  </p>
                  <div className="mt-3 flex space-x-2">
                    <Link to="/challenges/create">
                      <Button size="sm">Create Your First Challenge</Button>
                    </Link>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => refetchDashboard()}
                    >
                      Refresh
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Active Challenges</h3>
              </CardHeader>
              <CardBody>
                <p className="text-3xl font-bold text-primary-600">{stats.activeChallenges}</p>
                <p className="text-sm text-gray-500">Currently participating</p>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Completed Challenges</h3>
              </CardHeader>
              <CardBody>
                <p className="text-3xl font-bold text-green-600">{stats.completedChallenges}</p>
                <p className="text-sm text-gray-500">Total completed</p>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Success Rate</h3>
              </CardHeader>
              <CardBody>
                <p className="text-3xl font-bold text-blue-600">{stats.successRate}%</p>
                <p className="text-sm text-gray-500">Challenge completion</p>
              </CardBody>
            </Card>
          </div>

          {/* Recent Challenges */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Recent Challenges</h3>
                <Link to="/challenges">
                  <Button variant="outline" size="sm">View All</Button>
                </Link>
              </div>
            </CardHeader>
            <CardBody>
              {recentChallenges.length === 0 ? (
                <div className="text-center py-12">
                  <div className="mb-6">
                    <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-600 rounded-full mx-auto flex items-center justify-center mb-4 shadow-lg">
                      <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">Ready to Start Your Journey?</h3>
                    <p className="text-gray-600 mb-6">No challenges yet, but that's about to change! Create your first challenge and begin achieving your goals.</p>
                  </div>
                  <div className="flex justify-center space-x-3">
                    <Link to="/challenges/create">
                      <Button>
                        <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                        </svg>
                        Create Your First Challenge
                      </Button>
                    </Link>
                    <Link to="/challenges">
                      <Button variant="outline">Browse Public Challenges</Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {recentChallenges.map((challenge) => {
                    const status = getChallengeStatus(challenge);
                    const showProgress = canShowProgress(challenge);
                    
                    return (
                      <div 
                        key={challenge.id} 
                        className="overflow-hidden border border-gray-200 rounded-lg hover:shadow-lg transition-all duration-300 group"
                      >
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
                            <span className={`text-sm font-medium px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm ${status.color}`}>
                              {status.text}
                            </span>
                            {challenge.isOwner && (
                              <span className="text-xs bg-primary-100/90 text-primary-800 px-2 py-1 rounded-full backdrop-blur-sm">
                                Owner
                              </span>
                            )}
                          </div>

                          {/* Action Button Overlay */}
                          <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Link to={`/challenges/${challenge.id}`}>
                              <Button size="sm" className="bg-white/90 text-gray-900 hover:bg-white backdrop-blur-sm">
                                View →
                              </Button>
                            </Link>
                          </div>
                        </div>

                        {/* Challenge Info */}
                        <div className="p-4">
                          <div className="mb-3">
                            <div className="flex items-center gap-2 mb-2">
                              <ChallengeIconSVG 
                                title={challenge.title} 
                                description={challenge.description} 
                                size={20}
                                showBackground={true}
                                className="flex-shrink-0"
                              />
                              <h4 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors line-clamp-1">
                                {challenge.title}
                              </h4>
                            </div>
                            <p className="text-sm text-gray-600 line-clamp-2">{challenge.description}</p>
                          </div>
                          
                          {/* Progress Bar for challenges with goals */}
                          {showProgress && (
                            <div className="mb-3">
                              <ProgressBar
                                challenge={challenge}
                                showNumbers={true}
                                showPercentage={true}
                                size="sm"
                                color={status.text === 'Goal Achieved' ? 'success' : 'primary'}
                              />
                            </div>
                          )}
                          
                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span>{formatDate(challenge.startDate)} - {formatDate(challenge.endDate)}</span>
                            <Link to={`/challenges/${challenge.id}`}>
                              <Button variant="outline" size="sm" className="sm:hidden">
                                View
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold">Quick Actions</h3>
            </CardHeader>
            <CardBody>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Link to="/challenges/create">
                  <Button variant="outline" className="h-auto p-4 w-full flex flex-col items-center gap-2">
                    <span className="text-2xl">➕</span>
                    <span>Create Challenge</span>
                  </Button>
                </Link>
                <Link to="/challenges">
                  <Button variant="outline" className="h-auto p-4 w-full flex flex-col items-center gap-2">
                    <span className="text-2xl">🏆</span>
                    <span>Browse Challenges</span>
                  </Button>
                </Link>
                <Link to="/progress">
                  <Button variant="outline" className="h-auto p-4 w-full flex flex-col items-center gap-2">
                    <span className="text-2xl">📊</span>
                    <span>Track Progress</span>
                  </Button>
                </Link>
                <Link to="/leaderboard">
                  <Button variant="outline" className="h-auto p-4 w-full flex flex-col items-center gap-2">
                    <span className="text-2xl">🥇</span>
                    <span>Leaderboard</span>
                  </Button>
                </Link>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;