import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'validation',
  title: 'Validation',
  level: 'intermediate',
  minutes: 16,
  summary: 'Validating input in Spring Boot with Bean Validation: built-in constraints, `@Valid` and `@Validated`, validation groups, custom constraint annotations, and where business validation belongs instead.',

  definition: [
    'Bean Validation (Jakarta Validation, implemented by Hibernate Validator) checks constraints declared as annotations on fields, parameters and record components.',
  ],
  why: [
    'Validating at the edge turns bad input into clear 400 responses, protects the database and services from invalid data and documents the rules in the code.',
  ],
  internals: [
    '`@Valid @RequestBody` validates the body and throws `MethodArgumentNotValidException`; `@Validated` on a class enables method validation for parameters such as `@RequestParam @Min(1) int page`.',
    'In Spring Framework 6.1+, method parameter validation on controllers raises `HandlerMethodValidationException`.',
    '`@Valid` cascades into nested objects and collection elements.',
    'Custom constraints are an annotation plus a `ConstraintValidator`.',
  ],
  syntax: [
    {
      title: 'Common constraints',
      level: 'beginner',
      language: 'java',
      code: `record SignUp(@NotBlank @Size(max = 50) String name, @Email @NotBlank String email,
              @Size(min = 12, max = 128) String password, @Min(13) int age) { }`,
    },
  ],
  examples: [
    {
      title: 'Validating a request body',
      level: 'beginner',
      language: 'java',
      filename: 'SignUpController.java',
      code: `import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

record Address(@NotBlank String city, @Pattern(regexp = "\\\\d{6}") String pin) { }
record SignUp(@NotBlank @Size(max = 50) String name,
              @NotBlank @Email String email,
              @NotNull @Size(min = 12, max = 128) String password,
              @Valid @NotNull Address address,
              @Size(max = 5) List<@NotBlank String> interests) { }

@RestController
class SignUpController {
    @PostMapping("/api/v1/signups")
    ResponseEntity<Void> signUp(@Valid @RequestBody SignUp body) { return ResponseEntity.status(201).build(); }
}`,
      output: `POST {"name":"","email":"x","password":"short","address":{"city":"Pune","pin":"41"},"interests":[""]}
400 with field errors:
  address.pin: must match "\\d{6}"
  email: must be a well-formed email address
  interests[0].<list element>: must not be blank
  name: must not be blank
  password: size must be between 12 and 128`,
      steps: [
        '`@Valid` on the nested `Address` and type-use constraints on list elements cascade validation.',
        'All violations are collected before the exception is thrown.',
        'The exact error body depends on the exception handler; the field paths and messages come from Hibernate Validator.',
      ],
    },
    {
      title: 'Validating parameters and service methods',
      level: 'intermediate',
      language: 'java',
      filename: 'ProductListController.java',
      code: `import jakarta.validation.constraints.*;
import org.springframework.stereotype.Service;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
class ProductListController {
    @GetMapping("/api/v1/products")
    String list(@RequestParam(defaultValue = "0") @Min(0) int page,
                @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return "page " + page + " size " + size;
    }
}

@Service
@Validated
class PricingService {
    public long discounted(@Positive long priceCents, @DecimalMin("0") @DecimalMax("0.5") double rate) {
        return Math.round(priceCents * (1 - rate));
    }
}`,
      output: `GET /api/v1/products?size=500   -> 400 (HandlerMethodValidationException: size must be less than or equal to 100)
pricingService.discounted(1000, 0.9) -> ConstraintViolationException: discounted.rate: must be less than or equal to 0.5`,
      steps: [
        'Constraints directly on controller parameters are validated by Spring MVC\'s built-in method validation (6.1+).',
        '`@Validated` on a service class makes Spring create a proxy that validates method calls from other beans.',
        'Service-level constraints guard internal callers such as scheduled jobs, not just HTTP.',
      ],
    },
    {
      title: 'A custom constraint and a business check',
      level: 'advanced',
      language: 'java',
      filename: 'NotDisposable.java',
      code: `import jakarta.validation.*;
import java.lang.annotation.*;
import java.util.Set;

@Documented
@Constraint(validatedBy = NotDisposableValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
@interface NotDisposable {
    String message() default "disposable email domains are not allowed";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}

class NotDisposableValidator implements ConstraintValidator<NotDisposable, String> {
    private static final Set<String> BLOCKED = Set.of("mailinator.com", "tempmail.dev");
    public boolean isValid(String email, ConstraintValidatorContext ctx) {
        if (email == null || !email.contains("@")) return true;          // other constraints handle these
        return !BLOCKED.contains(email.substring(email.indexOf('@') + 1).toLowerCase());
    }
}

// In the service, a rule that needs the database:
// if (users.existsByEmailIgnoreCase(req.email())) throw new EmailTaken(req.email());   // mapped to 409`,
      output: `email "a@mailinator.com" -> 400 email: disposable email domains are not allowed
email "asha@example.test" already registered -> 409 Conflict`,
      steps: [
        'A validator should check one thing and return `true` for null so it composes with `@NotNull`.',
        'Uniqueness is checked in the service and guaranteed by a unique index, because two requests can race past the check.',
        '409 Conflict tells the client the input was well-formed but conflicts with existing state.',
      ],
    },
  ],
  lineByLine: [
    { code: '@RequestBody SignUp body (without @Valid)', note: 'Annotations on the record are ignored.' },
    { code: '@Email String email', note: 'null passes @Email; add @NotBlank if required.' },
  ],
  realWorld: [
    'A registration API checks syntax with annotations (email format, password length) and uniqueness of the email in the service, because uniqueness needs the database.',
  ],
  mistakes: [
    { mistake: 'Checking uniqueness with a custom annotation that queries the repository.', fix: 'Racy and hides database access; check in the service and rely on a unique constraint.' },
    { mistake: 'Returning only the first error.', fix: 'Clients must fix all fields in one round trip.' },
  ],
  bestPractices: [
    'Validate syntax and shape with annotations; validate business rules and anything needing data in services.',
    'Keep the database constraints too; validation is not a replacement for unique and not-null constraints.',
    'Return all field errors at once, not only the first.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you enable validation of a request body in Spring Boot?', answer: 'Add `spring-boot-starter-validation`, put constraints on the DTO and annotate the `@RequestBody` parameter with `@Valid` or `@Validated`; violations raise `MethodArgumentNotValidException`.' },
    { level: 'beginner', question: 'What is the difference between `@Valid` and `@Validated`?', answer: '`@Valid` is the Jakarta annotation that triggers validation and cascades into nested objects. `@Validated` is Spring\'s, supports validation groups and on a class enables method-level validation through a proxy.' },
    { level: 'intermediate', question: 'Why does `@Email` accept null?', answer: 'Bean Validation constraints treat null as valid, except `@NotNull` and related ones, so that optional fields can be validated when present; combine with `@NotBlank` for required fields.' },
    { level: 'intermediate', question: 'How do you write a custom constraint?', answer: 'Create an annotation with `@Constraint(validatedBy=...)`, `message`, `groups` and `payload`, and implement `ConstraintValidator` with the check in `isValid`.' },
    { level: 'advanced', question: 'What are validation groups used for?', answer: 'To apply different constraints in different situations, such as `OnCreate` requiring no id and `OnUpdate` requiring one, by selecting the group with `@Validated(OnCreate.class)`.' },
    { level: 'scenario', question: 'Two users register the same email at the same moment and both pass the uniqueness check. How do you make it correct?', answer: 'Add a unique index on the normalised email, catch the constraint violation on insert and map it to 409; the check in code is only for a friendly message, the database guarantees correctness.' },
    { level: 'production', question: 'What validation must happen on the server even if the Angular client already validates the form?', answer: 'All of it: client validation is for usability and can be bypassed with any HTTP tool. The server validates syntax, sizes, business rules and authorisation for every request.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Sign-up rules', task: 'Validate a sign-up DTO including a nested address and list elements.', expected: 'Invalid input returns all field errors.' },
    { level: 'intermediate', title: 'Custom constraint', task: 'Write a `@StrongPassword` constraint.', expected: 'Weak passwords produce a clear message.' },
    { level: 'advanced', title: 'Race-safe uniqueness', task: 'Enforce unique emails with an index and map the violation to 409.', expected: 'Two parallel requests produce one 201 and one 409.' },
  ],
  quiz: [
    { question: 'What makes Spring validate a @RequestBody?', options: ['The DTO annotations alone', '@Valid on the parameter', '@RestController'], answer: 1, explanation: 'The parameter must be marked for validation.' },
    { question: 'Where should "email must be unique" be enforced?', options: ['Only in Angular', 'Only with @Email', 'In the service and with a unique index'], answer: 2, explanation: 'Uniqueness needs the database.' },
    { question: 'What does a custom validator return for null by convention?', options: ['false', 'true', 'An exception'], answer: 1, explanation: 'Null is left to @NotNull.' },
  ],
  diagrams: [],
};
