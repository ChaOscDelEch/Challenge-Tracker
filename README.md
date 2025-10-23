# Challenge Tracker

A full-stack application for creating, managing, and tracking personal challenges with social features and leaderboards.

## 🚀 Features

- **User Authentication**: Secure registration and login system
- **Challenge Management**: Create, edit, and manage personal challenges
- **Progress Tracking**: Track daily progress with visual indicators
- **Social Features**: Join public challenges and compete with others
- **Leaderboards**: See how you rank against other participants
- **Beautiful UI**: Modern, responsive design with Tailwind CSS
- **Real-time Updates**: Live progress updates and notifications

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **React Query** for state management and API calls
- **React Router** for navigation
- **Lucide React** for icons

### Backend
- **.NET 9** Web API
- **Entity Framework Core** for database operations
- **SQL Server** for data storage
- **JWT Authentication** for secure user sessions
- **AutoMapper** for object mapping
- **FluentValidation** for input validation

## 📁 Project Structure

```
Challenge_tracker/
├── challenge-tracker-frontend/     # React frontend application
│   ├── src/
│   │   ├── components/            # Reusable UI components
│   │   ├── pages/                 # Page components
│   │   ├── hooks/                 # Custom React hooks
│   │   ├── context/               # React context providers
│   │   ├── lib/                   # Utility functions and API client
│   │   └── types/                 # TypeScript type definitions
│   └── public/                    # Static assets
│
├── ChallengeTracker.Api/          # .NET Web API backend
│   ├── Api/                       # API endpoints and middleware
│   ├── Application/               # Business logic and services
│   ├── Infrastructure/            # Database context and configurations
│   ├── Models/                    # Entity models
│   └── Dtos/                      # Data transfer objects
│
└── Challenge_tracker.sln          # Visual Studio solution file
```

## 🚦 Getting Started

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **.NET 9 SDK**
- **SQL Server** or **SQL Server Express**

### Backend Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/challenge-tracker.git
   cd challenge-tracker
   ```

2. **Navigate to the API project**
   ```bash
   cd ChallengeTracker.Api
   ```

3. **Install dependencies**
   ```bash
   dotnet restore
   ```

4. **Update database connection string**
   - Open `appsettings.Development.json`
   - Update the `DefaultConnection` string to match your SQL Server instance

5. **Run database migrations**
   ```bash
   dotnet ef database update
   ```

6. **Start the API server**
   ```bash
   dotnet run
   ```

The API will be available at `https://localhost:7071`

### Frontend Setup

1. **Navigate to the frontend directory**
   ```bash
   cd challenge-tracker-frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

The frontend will be available at `http://localhost:5173`

## 🔧 Environment Variables

Create a `.env` file in the frontend directory:

```env
VITE_API_BASE_URL=https://localhost:7071
VITE_UNSPLASH_ACCESS_KEY=your_unsplash_access_key_here
```

## 📱 Usage

1. **Register** a new account or **login** with existing credentials
2. **Create challenges** with custom goals, descriptions, and timeframes
3. **Track progress** daily by updating your completion status
4. **Join public challenges** to compete with other users
5. **View leaderboards** to see your ranking and progress
6. **Manage your profile** and challenge settings

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🐛 Issues

If you encounter any issues or have suggestions, please [create an issue](https://github.com/yourusername/challenge-tracker/issues) on GitHub.

## 📧 Contact

Your Name - your.email@example.com

Project Link: [https://github.com/yourusername/challenge-tracker](https://github.com/yourusername/challenge-tracker)