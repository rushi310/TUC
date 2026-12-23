import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'background-removal-and-video-captioning',
  title: 'Background Removal and Video Captioning',
  level: 'advanced',
  minutes: 16,
  summary: 'Build two practical media pipelines in Java: background removal using a segmentation service and alpha masks, and video captioning by extracting audio with FFmpeg, transcribing it with a speech-to-text model in Spring AI, and producing WebVTT subtitles.',

  definition: [
    'Background removal separates the subject of an image from its background. A segmentation model produces a mask, and the mask becomes the alpha (transparency) channel of a PNG.',
    'Video captioning turns spoken audio into timed text. The usual pipeline is: extract audio, transcribe it with timestamps, and write subtitles in a format such as WebVTT.',
  ],
  why: [
    'Product photos with transparent backgrounds and captioned videos are common requirements in e-commerce, learning platforms and social media.',
    'Captions are also an accessibility requirement: deaf and hard-of-hearing users depend on them.',
  ],
  internals: [
    'Chat models describe images but do not return pixel masks. Background removal uses a dedicated segmentation model, called through a provider API or run locally, for example with ONNX Runtime for Java.',
    'A mask is a grey-scale image: 255 keeps a pixel, 0 removes it, values in between give soft edges. Applying it means writing the mask value into each pixel’s alpha channel.',
    'FFmpeg extracts audio from video: `ffmpeg -i input.mp4 -vn -ac 1 -ar 16000 audio.mp3`, which also keeps the file small for upload limits.',
    'Spring AI’s `OpenAiAudioTranscriptionModel` sends audio to OpenAI’s transcription API; asking for the VTT response format returns ready-made subtitles.',
    'WebVTT files start with `WEBVTT`, followed by cues with `start --> end` times in `hh:mm:ss.mmm` and the caption text.',
  ],
  syntax: [
    {
      title: 'Extracting audio and transcribing to WebVTT',
      level: 'beginner',
      language: 'java',
      code: `new ProcessBuilder("ffmpeg", "-y", "-i", "lecture.mp4", "-vn", "-ac", "1", "-ar", "16000", "audio.mp3")
    .inheritIO().start().waitFor();

var options = OpenAiAudioTranscriptionOptions.builder()
    .responseFormat(OpenAiAudioApi.TranscriptResponseFormat.VTT)
    .language("en")
    .build();

String vtt = transcriptionModel.call(
    new AudioTranscriptionPrompt(new FileSystemResource("audio.mp3"), options))
    .getResult().getOutput();`,
    },
  ],
  examples: [
    {
      title: 'Applying a mask to an image',
      level: 'beginner',
      language: 'java',
      filename: 'ApplyMask.java',
      code: `BufferedImage photo = ImageIO.read(new File("shoe.jpg"));
BufferedImage mask = ImageIO.read(new File("shoe-mask.png"));   // from the segmentation model

BufferedImage out = new BufferedImage(photo.getWidth(), photo.getHeight(), BufferedImage.TYPE_INT_ARGB);
for (int y = 0; y < photo.getHeight(); y++) {
  for (int x = 0; x < photo.getWidth(); x++) {
    int rgb = photo.getRGB(x, y) & 0x00FFFFFF;
    int alpha = mask.getRGB(x, y) & 0xFF;          // grey value 0-255
    out.setRGB(x, y, (alpha << 24) | rgb);
  }
}
ImageIO.write(out, "png", new File("shoe-transparent.png"));`,
      steps: [
        'The segmentation step produces a mask the same size as the photo.',
        'Each pixel keeps its colour and takes its transparency from the mask.',
        'PNG is used because JPEG has no alpha channel.',
      ],
    },
    {
      title: 'A captioning job in Spring',
      level: 'intermediate',
      language: 'java',
      filename: 'CaptionService.java',
      code: `@Service
public class CaptionService {
  private final OpenAiAudioTranscriptionModel transcription;
  private final StorageService storage;

  // constructor omitted

  @Async
  public CompletableFuture<String> caption(Path video) throws Exception {
    Path audio = Files.createTempFile("audio", ".mp3");
    try {
      Process p = new ProcessBuilder("ffmpeg", "-y", "-i", video.toString(),
          "-vn", "-ac", "1", "-ar", "16000", audio.toString()).start();
      if (p.waitFor() != 0) throw new IllegalStateException("ffmpeg failed");

      var options = OpenAiAudioTranscriptionOptions.builder()
          .responseFormat(OpenAiAudioApi.TranscriptResponseFormat.VTT).build();
      String vtt = transcription.call(
          new AudioTranscriptionPrompt(new FileSystemResource(audio), options)).getResult().getOutput();

      return CompletableFuture.completedFuture(storage.save(video.getFileName() + ".vtt", vtt));
    } finally {
      Files.deleteIfExists(audio);
    }
  }
}`,
      steps: [
        'Captioning is slow, so it runs as a background job and the user is notified when it finishes.',
        'Arguments are passed to FFmpeg as a list, never through a shell string, to avoid command injection.',
        'Long recordings may exceed upload limits and must be split into segments whose timestamps are shifted when merged.',
      ],
    },
    {
      title: 'Writing WebVTT from timed segments',
      level: 'advanced',
      language: 'java',
      filename: 'VttWriter.java',
      runnable: true,
      code: `import java.util.*;

public class VttWriter {
  record Segment(double start, double end, String text) {}

  static String ts(double seconds) {
    long ms = Math.round(seconds * 1000);
    return String.format("%02d:%02d:%02d.%03d", ms / 3_600_000, ms / 60_000 % 60, ms / 1000 % 60, ms % 1000);
  }

  public static void main(String[] args) {
    List<Segment> segments = List.of(
        new Segment(0.0, 2.4, "Welcome to the Spring AI course."),
        new Segment(2.4, 5.85, "Today we build a captioning pipeline."),
        new Segment(61.2, 64.0, "First, we extract the audio."));
    StringBuilder vtt = new StringBuilder("WEBVTT\\n");
    int n = 1;
    for (Segment s : segments) {
      vtt.append("\\n").append(n++).append("\\n")
         .append(ts(s.start())).append(" --> ").append(ts(s.end())).append("\\n")
         .append(s.text()).append("\\n");
    }
    System.out.print(vtt);
  }
}`,
      output: `WEBVTT

1
00:00:00.000 --> 00:00:02.400
Welcome to the Spring AI course.

2
00:00:02.400 --> 00:00:05.850
Today we build a captioning pipeline.

3
00:01:01.200 --> 00:01:04.000
First, we extract the audio.
`,
      steps: [
        'Transcription APIs with segment timestamps (for example a verbose JSON format) give start, end and text per segment.',
        'Each cue gets a number, a time range and the text, separated by blank lines.',
        'An HTML `<track kind="captions" src="lecture.vtt" srclang="en">` element shows the captions in a video player.',
      ],
    },
  ],
  lineByLine: [
    { code: 'out.setRGB(x, y, (alpha << 24) | rgb);', note: 'The mask value becomes the pixel’s transparency.' },
    { code: '"-vn", "-ac", "1", "-ar", "16000"', note: 'No video, mono, 16 kHz: small audio that speech models handle well.' },
    { code: 'TranscriptResponseFormat.VTT', note: 'Ask the transcription API for subtitles directly.' },
  ],
  realWorld: [
    'Online shops creating consistent product images on white or transparent backgrounds.',
    'Learning platforms captioning every uploaded lecture for accessibility and search.',
  ],
  mistakes: [
    { mistake: 'Expecting a chat model to return a transparent PNG.', fix: 'Use a segmentation model for masks and compose the image in code.' },
    { mistake: 'Building FFmpeg commands by concatenating user file names into a shell string.', fix: 'Pass arguments as a list with `ProcessBuilder` and use generated file names.' },
    { mistake: 'Publishing auto-generated captions without review for important content.', fix: 'Let editors correct names and terms; provide a custom vocabulary or prompt where supported.' },
  ],
  bestPractices: [
    'Run media processing as background jobs with progress and retries.',
    'Delete temporary files in `finally` blocks.',
    'Store captions next to the video and serve them with a `<track>` element.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an alpha mask in background removal?', answer: 'A grey-scale image that says how visible each pixel is: white keeps it, black removes it, and grey gives partial transparency for soft edges.' },
    { level: 'beginner', question: 'What is WebVTT?', answer: 'A text subtitle format for the web: a `WEBVTT` header followed by cues with start and end times and the caption text, used by HTML video `<track>` elements.' },
    { level: 'intermediate', question: 'Why extract audio with FFmpeg before transcription?', answer: 'Speech APIs take audio, and a mono, low sample-rate compressed file is much smaller than the video, keeping uploads within size limits and faster.' },
    { level: 'intermediate', question: 'Which Spring AI class transcribes audio with OpenAI?', answer: '`OpenAiAudioTranscriptionModel`, called with an `AudioTranscriptionPrompt` and options such as response format and language.' },
    { level: 'advanced', question: 'How do you caption a two-hour video when the API has a file size limit?', answer: 'Split the audio into segments, ideally at silences, transcribe each, shift each segment’s timestamps by its start offset, and merge them into one VTT file.' },
    { level: 'scenario', question: 'Cut-out product photos have jagged edges around hair and fur. What do you improve?', answer: 'Use a model that outputs soft (non-binary) masks, keep partial alpha values, refine edges with matting, and run at sufficient resolution before downscaling.' },
    { level: 'production', question: 'How would you design a reliable captioning service for user uploads?', answer: 'Queue jobs, process them with workers using safe FFmpeg invocation, chunk long audio, retry transient API errors, store results and status, notify users, and monitor cost and failure rates.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Apply a mask', task: 'Combine a photo and a provided mask into a transparent PNG.', expected: 'The background is transparent in the output.' },
    { level: 'intermediate', title: 'Caption a clip', task: 'Extract audio from a short video and produce a VTT file with Spring AI.', expected: 'Captions play in an HTML video element.' },
    { level: 'advanced', title: 'Long video pipeline', task: 'Split a long recording, transcribe the parts and merge them with correct timestamps.', expected: 'Captions stay in sync across the whole video.' },
  ],
  quiz: [
    { question: 'Which file format keeps transparency?', options: ['JPEG', 'PNG', 'MP3'], answer: 1, explanation: 'PNG supports an alpha channel.' },
    { question: 'What does a WebVTT cue contain?', options: ['A time range and text', 'Only pixels', 'An API key'], answer: 0, explanation: 'Each cue has start and end times and caption text.' },
    { question: 'How should FFmpeg be started from Java?', options: ['A shell string with the user’s file name', 'ProcessBuilder with an argument list', 'Through the model'], answer: 1, explanation: 'Argument lists avoid shell injection.' },
  ],
  diagrams: [],
};
