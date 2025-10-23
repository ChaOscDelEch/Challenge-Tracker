import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';

interface RegisterForm {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState<RegisterForm>({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setIsLoading(false);
      return;
    }

    try {
      await register({
        displayName: formData.name,
        email: formData.email,
        password: formData.password
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full grid lg:grid-cols-2 gap-8 items-center">
        {/* Left Side - Motivational Content */}
        <div className="hidden lg:block space-y-8">
          <div className="text-center space-y-6">
            {/* Achievement Icons */}
            <div className="flex justify-center space-x-4">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center shadow-lg">
              <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
              </svg>
            </div>
              <div className="w-16 h-16 bg-gradient-to-br from-gray-400 to-gray-600 rounded-full flex items-center justify-center shadow-lg">
                <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                </svg>
              </div>
              <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center shadow-lg">
                <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                </svg>
              </div>
            </div>

            <h1 className="text-4xl font-bold text-gray-900">
              Begin Your 
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-blue-600"> Victory Journey</span>
            </h1>
            
            <p className="text-xl text-gray-600 max-w-lg mx-auto">
              Join the community of champions who are transforming their lives through meaningful challenges and celebrating every win.
            </p>
          </div>

          {/* Benefits */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800">What You'll Get:</h3>
            <ul className="space-y-3">
              {[
                { icon: '🎯', text: 'Set and track meaningful goals' },
                { icon: '🏆', text: 'Earn achievements and trophies' },
                { icon: '👥', text: 'Connect with like-minded achievers' },
                { icon: '📊', text: 'Visual progress tracking' },
                { icon: '🔥', text: 'Build unstoppable momentum' },
                { icon: '🎉', text: 'Celebrate every victory' }
              ].map((benefit, index) => (
                <li key={index} className="flex items-center space-x-3">
                  <span className="text-2xl">{benefit.icon}</span>
                  <span className="text-gray-700">{benefit.text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="text-center p-6 bg-gradient-to-r from-green-100 to-blue-100 rounded-lg">
            <p className="text-lg font-medium text-gray-800">
              "The journey of a thousand miles begins with a single step."
            </p>
            <p className="text-sm text-gray-600 mt-1">Start your first challenge today!</p>
          </div>
        </div>

        {/* Right Side - Register Form */}
        <div className="max-w-md w-full mx-auto">
          <Card>
            <CardHeader>
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-blue-600 rounded-full mx-auto flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">Join the Challenge!</h2>
                <p className="text-gray-600">Create your account and start achieving today</p>
              </div>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name
                  </label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter your full name"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address
                  </label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Enter your email"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                    Password
                  </label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Create a strong password"
                  />
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                    Confirm Password
                  </label>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    required
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    placeholder="Confirm your password"
                  />
                </div>

                <Button 
                  type="submit" 
                  variant="primary" 
                  size="lg"
                  disabled={isLoading}
                  className="w-full"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Joining the Champions...
                    </span>
                  ) : (
                    <>
                      Start My Challenge Journey{' '}
                      <svg className="inline w-5 h-5 ml-2" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 3C10.35 3 9 4.35 9 6C9 7.65 10.35 9 12 9C13.65 9 15 7.65 15 6C15 4.35 13.65 3 12 3ZM21 9V7L19.41 5.41C18.78 3.59 16.64 2.5 14.83 3.13C13.5 3.6 12.5 4.6 12.03 5.93C12.01 5.95 12.01 5.97 12 6C12.01 6.03 12.01 6.05 12.03 6.07C12.5 7.4 13.5 8.4 14.83 8.87C16.64 9.5 18.78 8.41 19.41 6.59L21 9ZM3 9V7L4.59 5.41C5.22 3.59 7.36 2.5 9.17 3.13C10.5 3.6 11.5 4.6 11.97 5.93C11.99 5.95 11.99 5.97 12 6C11.99 6.03 11.99 6.05 11.97 6.07C11.5 7.4 10.5 8.4 9.17 8.87C7.36 9.5 5.22 8.41 4.59 6.59L3 9ZM12 15C13.1 15 14 14.1 14 13S13.1 11 12 11 10 11.9 10 13 10.9 15 12 15ZM12 17L10.5 15.5C9.1 16.9 7.3 17.8 5.4 18.1C3.5 18.4 1.6 18 0 17V19C1.6 20 3.5 20.4 5.4 20.1C7.3 19.8 9.1 18.9 10.5 17.5L12 19L13.5 17.5C14.9 18.9 16.7 19.8 18.6 20.1C20.5 20.4 22.4 20 24 19V17C22.4 18 20.5 18.4 18.6 18.1C16.7 17.8 14.9 16.9 13.5 15.5L12 17Z" />
                      </svg>
                    </>
                  )}
                </Button>

                <div className="text-center">
                  <p className="text-sm text-gray-600">
                    Already a champion?{' '}
                    <Link 
                      to="/login" 
                      className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
                    >
                      Sign in to continue
                    </Link>
                  </p>
                </div>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;