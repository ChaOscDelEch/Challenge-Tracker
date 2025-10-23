import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { useCreateChallenge } from '../hooks/useQueries';
import type { CreateChallengeRequest, ChallengeVisibility, ProgressType } from '../types/index';

interface FormData {
  title: string;
  description: string;
  visibility: ChallengeVisibility;
  startDate: string;
  endDate: string;
  goalAmount: string;
  progressUnit: string;
  progressType: ProgressType;
}

interface FormErrors {
  title?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  general?: string;
}

const CreateChallengePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const createChallengeMutation = useCreateChallenge();
  
  const [formData, setFormData] = useState<FormData>({
    title: '',
    description: '',
    visibility: 'Public',
    startDate: '',
    endDate: '',
    goalAmount: '',
    progressUnit: '',
    progressType: 'Accumulative'
  });
  
  const [errors, setErrors] = useState<FormErrors>({});

  // Get today's date in YYYY-MM-DD format for min date validation
  const today = new Date().toISOString().split('T')[0];

  const validateForm = (): FormErrors => {
    const newErrors: FormErrors = {};

    // Title validation
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.trim().length < 3) {
      newErrors.title = 'Title must be at least 3 characters long';
    } else if (formData.title.trim().length > 100) {
      newErrors.title = 'Title must be less than 100 characters';
    }

    // Description validation
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (formData.description.trim().length < 10) {
      newErrors.description = 'Description must be at least 10 characters long';
    } else if (formData.description.trim().length > 500) {
      newErrors.description = 'Description must be less than 500 characters';
    }

    // Start date validation
    if (!formData.startDate) {
      newErrors.startDate = 'Start date is required';
    } else if (new Date(formData.startDate) < new Date(today)) {
      newErrors.startDate = 'Start date cannot be in the past';
    }

    // End date validation
    if (!formData.endDate) {
      newErrors.endDate = 'End date is required';
    } else if (formData.startDate && new Date(formData.endDate) <= new Date(formData.startDate)) {
      newErrors.endDate = 'End date must be after start date';
    }

    return newErrors;
  };

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear field-specific error when user starts typing
    if (errors[field as keyof FormErrors]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clear previous errors
    setErrors({});
    
    // Validate form
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      const challengeData: CreateChallengeRequest = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        visibility: formData.visibility,
        startDate: formData.startDate,
        endDate: formData.endDate,
        ...(formData.goalAmount && {
          goalAmount: parseInt(formData.goalAmount),
          progressUnit: formData.progressUnit.trim() || undefined,
          progressType: formData.progressType
        })
      };

      const createdChallenge = await createChallengeMutation.mutateAsync(challengeData);

      // Navigate to the newly created challenge
      navigate(`/challenges/${createdChallenge.id}`);
      
    } catch (err) {
      console.error('Failed to create challenge:', err);
      
      // Handle specific API errors
      if (err && typeof err === 'object' && 'response' in err) {
        const apiError = err as { response?: { data?: { detail?: string; title?: string } } };
        if (apiError.response?.data?.detail) {
          setErrors({ general: apiError.response.data.detail });
        } else if (apiError.response?.data?.title) {
          setErrors({ general: apiError.response.data.title });
        } else {
          setErrors({ general: 'Failed to create challenge. Please try again.' });
        }
      } else {
        setErrors({ general: 'Failed to create challenge. Please try again.' });
      }
    }
  };

  const handleCancel = () => {
    navigate('/dashboard');
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString();
  };

  const calculateDuration = () => {
    if (!formData.startDate || !formData.endDate) return '';
    
    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return `${diffDays} day${diffDays !== 1 ? 's' : ''}`;
  };

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Create New Challenge</h1>
              <p className="text-gray-600 mt-1">Set up a new challenge for you and others to participate in</p>
            </div>
            <Link to="/dashboard">
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="space-y-6">
              {/* General Error */}
              {errors.general && (
                <div className="bg-red-50 border border-red-200 rounded-md p-4">
                  <p className="text-red-800">{errors.general}</p>
                </div>
              )}

              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <h3 className="text-lg font-semibold">Basic Information</h3>
                </CardHeader>
                <CardBody className="space-y-4">
                  {/* Title */}
                  <div>
                    <label htmlFor="title" className="input-label">
                      Challenge Title *
                    </label>
                    <Input
                      id="title"
                      type="text"
                      value={formData.title}
                      onChange={(e) => handleInputChange('title', e.target.value)}
                      placeholder="Enter a compelling challenge title"
                      className={errors.title ? 'border-red-500' : ''}
                      maxLength={100}
                    />
                    {errors.title && <p className="input-error">{errors.title}</p>}
                    <p className="text-xs text-gray-500 mt-1">
                      {formData.title.length}/100 characters
                    </p>
                  </div>

                  {/* Description */}
                  <div>
                    <label htmlFor="description" className="input-label">
                      Description *
                    </label>
                    <textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                      placeholder="Describe what this challenge is about, rules, goals, etc."
                      className={`block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 resize-none ${
                        errors.description ? 'border-red-500' : ''
                      }`}
                      rows={4}
                      maxLength={500}
                    />
                    {errors.description && <p className="input-error">{errors.description}</p>}
                    <p className="text-xs text-gray-500 mt-1">
                      {formData.description.length}/500 characters
                    </p>
                  </div>

                  {/* Visibility */}
                  <div>
                    <label className="input-label">Visibility *</label>
                    <div className="mt-2 space-y-2">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="visibility"
                          value="Public"
                          checked={formData.visibility === 'Public'}
                          onChange={(e) => handleInputChange('visibility', e.target.value as ChallengeVisibility)}
                          className="mr-2"
                        />
                        <div>
                          <span className="font-medium">Public</span>
                          <p className="text-sm text-gray-500">Anyone can see and join this challenge</p>
                        </div>
                      </label>
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="visibility"
                          value="Private"
                          checked={formData.visibility === 'Private'}
                          onChange={(e) => handleInputChange('visibility', e.target.value as ChallengeVisibility)}
                          className="mr-2"
                        />
                        <div>
                          <span className="font-medium">Private</span>
                          <p className="text-sm text-gray-500">Only you can invite others to join</p>
                        </div>
                      </label>
                    </div>
                  </div>
                </CardBody>
              </Card>

              {/* Schedule */}
              <Card>
                <CardHeader>
                  <h3 className="text-lg font-semibold">Schedule</h3>
                </CardHeader>
                <CardBody className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Start Date */}
                    <div>
                      <label htmlFor="startDate" className="input-label">
                        Start Date *
                      </label>
                      <Input
                        id="startDate"
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => handleInputChange('startDate', e.target.value)}
                        min={today}
                        className={errors.startDate ? 'border-red-500' : ''}
                      />
                      {errors.startDate && <p className="input-error">{errors.startDate}</p>}
                    </div>

                    {/* End Date */}
                    <div>
                      <label htmlFor="endDate" className="input-label">
                        End Date *
                      </label>
                      <Input
                        id="endDate"
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => handleInputChange('endDate', e.target.value)}
                        min={formData.startDate || today}
                        className={errors.endDate ? 'border-red-500' : ''}
                      />
                      {errors.endDate && <p className="input-error">{errors.endDate}</p>}
                    </div>
                  </div>

                  {/* Duration Display */}
                  {formData.startDate && formData.endDate && !errors.startDate && !errors.endDate && (
                    <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                      <p className="text-blue-800 text-sm">
                        <strong>Duration:</strong> {calculateDuration()} 
                        ({formatDate(formData.startDate)} to {formatDate(formData.endDate)})
                      </p>
                    </div>
                  )}
                </CardBody>
              </Card>

              {/* Progress Tracking (Optional) */}
              <Card>
                <CardHeader>
                  <h3 className="text-lg font-semibold">Progress Tracking (Optional)</h3>
                  <p className="text-sm text-gray-600">Set a measurable goal to track progress with a visual progress bar</p>
                </CardHeader>
                <CardBody className="space-y-4">
                  {/* Progress Type Selection */}
                  {formData.goalAmount && (
                    <div>
                      <label className="input-label">Progress Type *</label>
                      <div className="mt-2 space-y-2">
                        <label className="flex items-center">
                          <input
                            type="radio"
                            name="progressType"
                            value="Accumulative"
                            checked={formData.progressType === 'Accumulative'}
                            onChange={(e) => handleInputChange('progressType', e.target.value as ProgressType)}
                            className="mr-2"
                          />
                          <div>
                            <span className="font-medium">Accumulative Progress</span>
                            <p className="text-sm text-gray-500">Add progress toward your goal (e.g., 5 of 100 pages read, 3 of 20 workouts done)</p>
                          </div>
                        </label>
                        <label className="flex items-center">
                          <input
                            type="radio"
                            name="progressType"
                            value="Countdown"
                            checked={formData.progressType === 'Countdown'}
                            onChange={(e) => handleInputChange('progressType', e.target.value as ProgressType)}
                            className="mr-2"
                          />
                          <div>
                            <span className="font-medium">Countdown Progress</span>
                            <p className="text-sm text-gray-500">Track time spent reducing available time (e.g., 8 hours spent of 100 hours total)</p>
                          </div>
                        </label>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Goal Amount */}
                    <div>
                      <label htmlFor="goalAmount" className="input-label">
                        Goal Amount
                      </label>
                      <Input
                        id="goalAmount"
                        type="number"
                        value={formData.goalAmount}
                        onChange={(e) => handleInputChange('goalAmount', e.target.value)}
                        placeholder="e.g., 100, 30, 1000"
                        min="1"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {formData.progressType === 'Countdown' 
                          ? 'Total time/budget available' 
                          : 'Target amount to achieve'
                        }
                      </p>
                    </div>

                    {/* Progress Unit */}
                    <div>
                      <label htmlFor="progressUnit" className="input-label">
                        Unit of Measurement
                      </label>
                      <Input
                        id="progressUnit"
                        type="text"
                        value={formData.progressUnit}
                        onChange={(e) => handleInputChange('progressUnit', e.target.value)}
                        placeholder={formData.progressType === 'Countdown' 
                          ? "e.g., hours, days, budget" 
                          : "e.g., villains fought, pages, workouts"
                        }
                        maxLength={20}
                        disabled={!formData.goalAmount}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        What you're measuring (optional)
                      </p>
                    </div>
                  </div>

                  {/* Progress Preview */}
                  {formData.goalAmount && (
                    <div className="bg-primary-50 border border-primary-200 rounded-md p-4">
                      <h4 className="text-sm font-medium text-primary-900 mb-2">Progress Bar Preview</h4>
                      <div className="max-w-md">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium text-primary-600">
                            {formData.progressType === 'Countdown' 
                              ? `0 spent, ${parseInt(formData.goalAmount || '0').toLocaleString()} remaining of ${parseInt(formData.goalAmount || '0').toLocaleString()} ${formData.progressUnit}`
                              : `0 of ${parseInt(formData.goalAmount || '0').toLocaleString()} ${formData.progressUnit}`
                            }
                          </span>
                          <span className="text-sm font-medium text-primary-600">0%</span>
                        </div>
                        <div className="w-full h-3 bg-primary-200 rounded-full overflow-hidden">
                          <div className="h-full bg-primary-500 rounded-full transition-all duration-300" style={{ width: '0%' }} />
                        </div>
                      </div>
                      <div className="mt-2">
                        <p className="text-xs text-primary-700">
                          This progress bar will be visible to all challenge participants
                        </p>
                        <p className="text-xs text-primary-600 mt-1">
                          <strong>Example entry:</strong> {' '}
                          {formData.progressType === 'Countdown' 
                            ? `"Spent 2 ${formData.progressUnit || 'hours'} working on the challenge today"`
                            : `"Completed 5 ${formData.progressUnit || 'tasks'} - great progress!"`
                          }
                        </p>
                      </div>
                    </div>
                  )}
                </CardBody>
              </Card>

              {/* Preview */}
              <Card>
                <CardHeader>
                  <h3 className="text-lg font-semibold">Challenge Preview</h3>
                </CardHeader>
                <CardBody>
                  <div className="bg-gradient-to-r from-yellow-50/70 to-orange-50/70 rounded-lg p-4 backdrop-blur-sm">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="text-lg font-semibold text-gray-900">
                          {formData.title || 'Challenge Title'}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                            {formData.visibility}
                          </span>
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                            Upcoming
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className="text-gray-600 mb-3">
                      {formData.description || 'Challenge description will appear here...'}
                    </p>
                    <p className="text-sm text-gray-500">
                      Created by {user?.displayName} • {' '}
                      {formData.startDate && formData.endDate 
                        ? `${formatDate(formData.startDate)} - ${formatDate(formData.endDate)}`
                        : 'Date range not set'
                      }
                    </p>
                  </div>
                </CardBody>
              </Card>

              {/* Actions */}
              <div className="flex justify-end gap-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={handleCancel}
                  disabled={createChallengeMutation.isPending}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  loading={createChallengeMutation.isPending}
                  disabled={createChallengeMutation.isPending}
                >
                  Create Challenge
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateChallengePage;