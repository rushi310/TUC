import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'multimodal-and-image-generation',
  title: 'Multimodal Input and Image Generation',
  level: 'intermediate',
  minutes: 14,
  summary: 'Send images alongside text to vision-capable chat models with Spring AI media, generate images with ImageModel and image options, handle base64 and URL results, and apply size, cost, privacy and content-safety rules.',

  definition: [
    'Multimodal models accept more than text, such as images, and can describe, compare or extract information from them.',
    'Image generation models create new images from a text prompt. In Spring AI they are used through `ImageModel` and `ImagePrompt`.',
  ],
  why: [
    'Many business inputs are visual: receipts, screenshots, product photos and diagrams.',
    'Generated images are useful for drafts, placeholders and creative tools, as long as usage rights and safety are handled.',
  ],
  internals: [
    'With ChatClient you attach media to the user message: `.user(u -> u.text("...").media(MimeTypeUtils.IMAGE_PNG, resource))`.',
    'Images are sent as base64 data or URLs and are counted as input tokens; larger images cost more.',
    '`ImageModel.call(new ImagePrompt(text, options))` returns an `ImageResponse` whose result holds a URL or base64 data, depending on options.',
    'Generation options include model, size, quality, number of images and response format; available values depend on the provider.',
  ],
  syntax: [
    {
      title: 'Asking about an image',
      level: 'beginner',
      language: 'java',
      code: `Resource receipt = new ClassPathResource("samples/receipt.png");

String answer = chatClient.prompt()
    .user(u -> u.text("What is the total amount and the store name on this receipt?")
        .media(MimeTypeUtils.IMAGE_PNG, receipt))
    .call()
    .content();`,
    },
  ],
  examples: [
    {
      title: 'Structured data from a photo',
      level: 'beginner',
      language: 'java',
      filename: 'ReceiptReader.java',
      code: `public record Receipt(String store, String date, double total, String currency) {}

public Receipt read(MultipartFile upload) {
  MimeType type = MimeTypeUtils.parseMimeType(upload.getContentType());
  return chatClient.prompt()
      .user(u -> u.text("Extract the receipt fields. Use null when unreadable.")
          .media(type, upload.getResource()))
      .call()
      .entity(Receipt.class);
}`,
      steps: [
        'The uploaded image is attached as media with its MIME type.',
        'Structured output turns the image into a record.',
        'Validate the upload type and size before sending it to the model.',
      ],
    },
    {
      title: 'Generating an image',
      level: 'intermediate',
      language: 'java',
      filename: 'BannerService.java',
      code: `@Service
public class BannerService {
  private final ImageModel imageModel;

  public BannerService(ImageModel imageModel) { this.imageModel = imageModel; }

  public String banner(String theme) {
    ImageResponse response = imageModel.call(new ImagePrompt(
        "Flat illustration banner for a bookshop winter sale, theme: " + theme + ". No text.",
        OpenAiImageOptions.builder()
            .model("dall-e-3")
            .width(1792).height(1024)
            .quality("standard")
            .N(1)
            .build()));
    return response.getResult().getOutput().getUrl();
  }
}`,
      steps: [
        'The OpenAI starter auto-configures an `ImageModel` alongside the chat model.',
        'Options pick the model, size and quality; supported values depend on the provider and model.',
        'Returned URLs expire, so download and store images you want to keep.',
      ],
    },
    {
      title: 'Checking uploads before sending them',
      level: 'advanced',
      language: 'java',
      filename: 'UploadCheck.java',
      runnable: true,
      code: `import java.util.*;

public class UploadCheck {
  static final Set<String> ALLOWED = Set.of("image/png", "image/jpeg", "image/webp");
  static final long MAX_BYTES = 5 * 1024 * 1024;

  static String check(String name, String type, long bytes) {
    if (!ALLOWED.contains(type)) return name + ": rejected, type " + type;
    if (bytes > MAX_BYTES) return name + ": rejected, " + bytes / (1024 * 1024) + " MB is over 5 MB";
    return name + ": accepted";
  }

  public static void main(String[] args) {
    System.out.println(check("receipt.png", "image/png", 820_000));
    System.out.println(check("scan.tiff", "image/tiff", 400_000));
    System.out.println(check("photo.jpg", "image/jpeg", 12L * 1024 * 1024));
  }
}`,
      output: `receipt.png: accepted
scan.tiff: rejected, type image/tiff
photo.jpg: rejected, 12 MB is over 5 MB`,
      steps: [
        'Only formats the model supports are forwarded.',
        'A size limit protects cost, latency and memory.',
        'In production also check the real file signature, not just the declared type, and resize large images.',
      ],
    },
  ],
  lineByLine: [
    { code: '.media(MimeTypeUtils.IMAGE_PNG, receipt)', note: 'Attaches the image to the user message.' },
    { code: 'new ImagePrompt(text, options)', note: 'A generation request with provider options.' },
    { code: 'response.getResult().getOutput().getUrl()', note: 'Where the generated image can be downloaded.' },
  ],
  realWorld: [
    'Expense apps reading receipts; insurance apps describing damage photos.',
    'Marketing tools generating draft visuals for review by designers.',
  ],
  mistakes: [
    { mistake: 'Sending full-resolution photos for simple questions.', fix: 'Resize images to what the task needs to cut tokens and latency.' },
    { mistake: 'Relying on expiring image URLs.', fix: 'Download and store generated images.' },
    { mistake: 'Sending personal documents to a provider without a data agreement.', fix: 'Check privacy rules and redact or keep sensitive images out.' },
  ],
  bestPractices: [
    'Validate type, size and content of uploads.',
    'Use structured output for extraction from images.',
    'Review generated images before publishing and record the prompt used.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a multimodal model?', answer: 'A model that accepts more than one kind of input, such as text and images, and can reason about them together.' },
    { level: 'beginner', question: 'How do you attach an image to a prompt in Spring AI?', answer: 'In the user spec: `.user(u -> u.text("...").media(mimeType, resource))`.' },
    { level: 'intermediate', question: 'Which Spring AI types are used for image generation?', answer: '`ImageModel` is called with an `ImagePrompt` containing text and `ImageOptions`, returning an `ImageResponse` with URL or base64 results.' },
    { level: 'intermediate', question: 'How do images affect token usage?', answer: 'Images are converted into input tokens; larger and more detailed images cost more, so resizing reduces cost.' },
    { level: 'advanced', question: 'What risks come with letting users upload images to an LLM feature?', answer: 'Personal data exposure, oversized files, unsupported or malicious files, and instructions hidden in images. Validate files, limit size, follow data policies and treat image content as untrusted.' },
    { level: 'scenario', question: 'Receipt extraction is accurate on scans but poor on phone photos. What do you try?', answer: 'Preprocess images (crop, rotate, improve contrast), ensure resolution is sufficient for the text, give clearer instructions and evaluate on a set of real phone photos.' },
    { level: 'production', question: 'How do you store and serve generated images reliably?', answer: 'Download them immediately into object storage, save the prompt and metadata, serve them through a CDN, and never depend on the provider’s temporary URLs.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Describe an image', task: 'Send a local image to a vision model and print a description.', expected: 'An accurate description of the image.' },
    { level: 'intermediate', title: 'Receipt to record', task: 'Extract receipt fields from uploaded images into a record.', expected: 'Validated records for five receipts.' },
    { level: 'advanced', title: 'Image generator', task: 'Build an endpoint that generates, stores and serves banner images.', expected: 'Images persist after provider URLs expire.' },
  ],
  quiz: [
    { question: 'Which method attaches an image in the user spec?', options: ['.media(...)', '.image(...)', '.attach(...)'], answer: 0, explanation: '`media` adds content with a MIME type.' },
    { question: 'Which interface generates images?', options: ['ChatModel', 'ImageModel', 'VectorStore'], answer: 1, explanation: '`ImageModel` handles image generation.' },
    { question: 'Why resize images before sending them?', options: ['To lower tokens and latency', 'Models need exactly 64 px', 'It is required by Spring'], answer: 0, explanation: 'Smaller images cost less and are faster.' },
  ],
  diagrams: [],
};
