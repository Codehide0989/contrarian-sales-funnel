# YouTube Video Setup Guide

## Overview
The course player now uses `react-youtube` to embed YouTube videos for course lessons.

## Supported YouTube URL Formats

The system automatically extracts the video ID from various YouTube URL formats:

### 1. Standard YouTube URL
```
https://www.youtube.com/watch?v=dQw4w9WgXcQ
```

### 2. Short YouTube URL
```
https://youtu.be/dQw4w9WgXcQ
```

### 3. Embed URL
```
https://www.youtube.com/embed/dQw4w9WgXcQ
```

### 4. Direct Video ID
```
dQw4w9WgXcQ
```

## Setting Up Course Videos

### In Your Course Model
When creating or updating lessons, set the `videoUrl` field to any of the supported YouTube URL formats:

```javascript
{
  title: "Introduction to Business Acquisition",
  videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", // Any format works
  videoDuration: 600, // Duration in seconds (optional)
  order: 1
}
```

### Admin Interface
When adding lessons through the admin panel, simply paste the YouTube URL in the video URL field. The system will automatically:
- Extract the video ID
- Embed the video player
- Handle player controls
- Track video state (playing, paused, ended)

## Features

### Automatic Completion
- Lessons are automatically marked as complete when the video ends
- Students can also manually mark lessons as complete

### Keyboard Controls
- **Space**: Play/Pause
- **← Arrow**: Previous Lesson
- **→ Arrow**: Next Lesson
- **F Key**: Toggle Fullscreen

### Player Options
The YouTube player is configured with:
- Standard YouTube controls
- Modest branding (minimal YouTube logo)
- No related videos from other channels
- Responsive aspect ratio (16:9)

## Testing

To test video playback:

1. Add a lesson with a YouTube URL
2. Navigate to the course details page
3. Click on the lesson
4. Video should load and play automatically

## Troubleshooting

### Video Not Loading
- Verify the YouTube URL is valid
- Check that the video is publicly accessible
- Ensure the video is not age-restricted
- Video must not be blocked in your region

### Invalid URL Error
- The system shows "Invalid YouTube URL" if it cannot extract a video ID
- Double-check the URL format
- Try using the direct video ID format

## Example Course JSON

```json
{
  "title": "Complete Business Acquisition Course",
  "modules": [
    {
      "title": "Getting Started",
      "lessons": [
        {
          "title": "Welcome & Overview",
          "videoUrl": "https://www.youtube.com/watch?v=VIDEO_ID_1",
          "videoDuration": 300,
          "description": "Introduction to the course"
        },
        {
          "title": "Setting Up Your Mindset",
          "videoUrl": "https://youtu.be/VIDEO_ID_2",
          "videoDuration": 450,
          "description": "Learn the right mindset for success"
        }
      ]
    }
  ]
}
```

## API Reference

### getYouTubeVideoId(url: string)
Extracts video ID from various YouTube URL formats.

**Parameters:**
- `url`: YouTube URL or direct video ID

**Returns:**
- Video ID string or `null` if invalid

**Example:**
```typescript
getYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
// Returns: 'dQw4w9WgXcQ'
```

## Best Practices

1. **Use Public Videos**: Ensure all course videos are publicly accessible
2. **Set Duration**: Include `videoDuration` in seconds for better UX
3. **Test URLs**: Always test YouTube URLs before publishing courses
4. **Consistent Format**: While any format works, using standard YouTube URLs is recommended
5. **Video Quality**: Upload videos in at least 720p for better learning experience

## Migration from Native Video

If you were previously using native HTML5 video with MP4 files:

1. Upload your videos to YouTube (can be unlisted)
2. Copy the YouTube URL
3. Update the `videoUrl` field in your lesson documents
4. The system will automatically use the YouTube player

## Security & Privacy

- YouTube player uses modest branding to minimize distractions
- Related videos are limited to same channel only
- No YouTube cookies until user plays video
- Embedded player respects YouTube's terms of service

