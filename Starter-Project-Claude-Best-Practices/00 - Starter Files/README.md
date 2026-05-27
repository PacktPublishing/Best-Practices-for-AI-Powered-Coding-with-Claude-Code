# AI Slide Deck Generator

A full-stack web application that converts Markdown content into beautiful slide presentations with AI enhancement capabilities.

## Features

- **Markdown to Slides**: Convert Markdown content into structured presentations
- **AI Enhancement**: Improve content using OpenAI API (optional)
- **Multiple Themes**: Choose from various professional themes
- **Real-time Preview**: See your slides as you create them
- **Multiple Export Formats**: PDF, HTML, Markdown, and JSON
- **Interactive Navigation**: Keyboard shortcuts and click navigation
- **File Upload**: Upload existing Markdown files
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

### Backend
- **Node.js** with Express
- **OpenAI API** for content enhancement
- **Puppeteer** for PDF generation
- **Multer** for file uploads
- **Helmet** for security
- **Joi** for input validation

### Frontend
- **React.js** with modern hooks
- **React Markdown** for rendering
- **Syntax highlighting** for code blocks
- **Keyboard shortcuts** for navigation
- **Responsive CSS Grid** layout

## Project Structure

```
my_project/
├── server/
│   ├── index.js                 # Main server file
│   ├── middleware/
│   │   └── validation.js        # Input validation
│   ├── services/
│   │   ├── aiService.js         # OpenAI integration
│   │   ├── slideGenerator.js    # Core slide generation
│   │   └── exportService.js     # Export functionality
│   ├── utils/
│   │   └── markdownParser.js    # Markdown parsing
│   └── routes/
│       └── slides.js            # API routes
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── MarkdownEditor.js    # Content input
│   │   │   ├── SlidePreview.js      # Slide display
│   │   │   ├── ThemeSelector.js     # Theme chooser
│   │   │   └── ExportOptions.js     # Export controls
│   │   ├── services/
│   │   │   └── api.js               # API client
│   │   ├── hooks/
│   │   │   └── useSlides.js         # State management
│   │   └── styles/
│   │       └── index.css            # Global styles
├── uploads/                     # Temporary file storage
├── exports/                     # Generated exports
└── sample.md                   # Example content
```

## Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd my_project
   ```

2. **Install backend dependencies**:
   ```bash
   cd server
   npm install
   ```

3. **Install frontend dependencies**:
   ```bash
   cd ../client
   npm install
   ```

4. **Environment setup**:
   ```bash
   cd ../server
   cp .env.example .env
   # Edit .env and add your OpenAI API key (optional)
   ```

## Usage

### Development Mode

1. **Start the backend server**:
   ```bash
   cd server
   npm run dev
   ```

2. **Start the frontend** (in a new terminal):
   ```bash
   cd client
   npm start
   ```

3. **Or run both together** (from server directory):
   ```bash
   npm run dev:both
   ```

4. **Open your browser** and navigate to `http://localhost:3000`

### Production Mode

1. **Build the frontend**:
   ```bash
   cd client
   npm run build
   ```

2. **Start the backend**:
   ```bash
   cd ../server
   npm start
   ```

## API Endpoints

- `POST /api/slides/generate` - Generate slides from Markdown
- `POST /api/slides/upload` - Upload and process Markdown files
- `POST /api/slides/enhance/:slideId` - Enhance slide with AI
- `GET /api/slides/themes` - Get available themes
- `POST /api/slides/export/:format` - Export presentation
- `GET /api/slides/ai/status` - Check AI service availability

## Keyboard Shortcuts

- **← →** or **Space**: Navigate between slides
- **1-9**: Jump to specific slide
- **Ctrl+Enter**: Generate slides from editor
- **Ctrl+F**: Toggle fullscreen mode

## Configuration

### Environment Variables

Create a `.env` file in the server directory:

```env
OPENAI_API_KEY=your_openai_api_key_here
PORT=3001
```

### Security Features

- File upload restrictions (Markdown files only, 10MB limit)
- Input sanitization and validation
- Rate limiting
- Helmet security headers
- Error message sanitization

## Export Formats

- **PDF**: Professional presentation format with pagination
- **HTML**: Interactive web presentation with navigation
- **Markdown**: Source Markdown with slide separators
- **JSON**: Raw presentation data with metadata

## Themes

Available themes:
- **Default**: Clean white background
- **Dark**: Modern dark theme
- **Blue**: Professional blue theme
- **Green**: Nature-inspired green theme

## AI Enhancement

When an OpenAI API key is configured:
- Content can be enhanced for clarity and engagement
- Slide-specific improvements based on content type
- Optional feature that works without API key

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Troubleshooting

### Common Issues

1. **Server won't start**: Check if port 3001 is available
2. **AI features disabled**: Verify OpenAI API key is set
3. **File upload fails**: Ensure uploads directory exists
4. **PDF export fails**: Check Puppeteer dependencies

### System Requirements

- Node.js 16+ 
- npm 7+
- Modern web browser
- ~500MB disk space for dependencies

## License

This project is open source and available under the MIT License.

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review error messages in browser console
3. Check server logs for backend issues
4. Create an issue on the repository