import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'date-and-time-api',
  title: 'Date and Time API',
  level: 'intermediate',
  minutes: 20,
  summary: 'Dates and times with java.time: LocalDate, LocalDateTime, ZonedDateTime, Instant, Duration, Period and formatting.',

  definition: [
    'The package `java.time` (since Java 8) contains immutable classes for dates, times, time zones and time spans.',
  ],
  why: [
    'Appointments, deadlines and time stamps are in every application. Wrong time zones and the old class `Date` cause errors that often only appear in spring or autumn.',
  ],
  internals: [
    '`LocalDate` (day), `LocalTime` (time), `LocalDateTime` (both, without a zone).',
    '`Instant`: a point on the world timeline, for storage and logs. `ZonedDateTime`: with a time zone such as `Europe/Berlin`. `OffsetDateTime`: with a fixed distance from UTC.',
    '`Period` (years, months, days) for dates, `Duration` (seconds, nanoseconds) for times.',
    'All methods return a new object: `date.plusDays(1)`.',
    'Format: `DateTimeFormatter.ofPattern("dd.MM.yyyy")`. `uuuu` with `ResolverStyle.STRICT` rejects 31.02.',
    '`ChronoUnit.DAYS.between(a, b)` counts units.',
    '`Clock` makes the current time replaceable for tests.',
    'Old classes: `Date`, `Calendar`, `SimpleDateFormat` (not thread-safe). Only for conversion: `date.toInstant()`.',
  ],
  syntax: [
    {
      title: 'Creating and calculating',
      level: 'intermediate',
      language: 'java',
      code: `LocalDate day = LocalDate.of(2026, 3, 15);
day.plusMonths(1).withDayOfMonth(1);                        // 2026-04-01
LocalDateTime meeting = day.atTime(14, 30);
ZonedDateTime berlin = meeting.atZone(ZoneId.of("Europe/Berlin"));
Instant instant = berlin.toInstant();                       // for storage
Period age = Period.between(birthday, day);
Duration length = Duration.ofMinutes(90);
day.format(DateTimeFormatter.ofPattern("dd.MM.yyyy"));      // 15.03.2026`,
    },
  ],
  examples: [
    {
      title: 'Calculating with dates',
      level: 'beginner',
      language: 'java',
      filename: 'DateBasics.java',
      code: `import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;

public class DateBasics {
    public static void main(String[] args) {
        LocalDate day = LocalDate.of(2026, 3, 15);
        System.out.println(day.plusDays(20) + " " + day.minusMonths(1) + " " + day.getDayOfWeek() + " " + day.isLeapYear());
        System.out.println(LocalDate.of(2026, 1, 31).plusMonths(1));
        System.out.println(day.with(TemporalAdjusters.lastDayOfMonth()) + " " + day.with(TemporalAdjusters.next(DayOfWeek.MONDAY)));

        LocalDate birthday = LocalDate.of(2000, 5, 20);
        Period age = Period.between(birthday, day);
        System.out.println(age.getYears() + " years " + age.getMonths() + " months, " + ChronoUnit.DAYS.between(birthday, day) + " days");
        System.out.println(day.isAfter(birthday) + " " + day.format(DateTimeFormatter.ofPattern("dd.MM.yyyy")) + " " + LocalDate.parse("01.12.2026", DateTimeFormatter.ofPattern("dd.MM.yyyy")));
    }
}`,
      output: `2026-04-04 2026-02-15 SUNDAY false
2026-02-28
2026-03-31 2026-03-16
25 years 9 months, 9430 days
true 15.03.2026 2026-12-01`,
      runnable: true,
      steps: [
        '31 January plus one month is 28 February, the last valid day.',
        'Months are counted from 1, unlike in the old class `Calendar`.',
        '`Period` gives years, months and days; `ChronoUnit` counts in a single unit.',
      ],
    },
    {
      title: 'Time zones',
      level: 'intermediate',
      language: 'java',
      filename: 'Zones.java',
      code: `import java.time.*;
import java.time.format.DateTimeFormatter;

public class Zones {
    public static void main(String[] args) {
        ZoneId berlin = ZoneId.of("Europe/Berlin"), kolkata = ZoneId.of("Asia/Kolkata");
        ZonedDateTime call = ZonedDateTime.of(2026, 7, 1, 10, 0, 0, 0, berlin);
        DateTimeFormatter f = DateTimeFormatter.ofPattern("dd.MM. HH:mm");
        System.out.println(call.format(f) + " Berlin = " + call.withZoneSameInstant(kolkata).format(f) + " Kolkata = " + call.toInstant());

        // Clocks go forward on 29 March 2026 at 2:00 in Berlin
        ZonedDateTime before = ZonedDateTime.of(2026, 3, 28, 12, 0, 0, 0, berlin);
        System.out.println(before.plusDays(1).format(f) + " | " + before.plusHours(24).format(f));
        System.out.println("hours between: " + Duration.between(before, before.plusDays(1)).toHours());
        System.out.println(ZonedDateTime.of(2026, 3, 29, 2, 30, 0, 0, berlin).toLocalTime());           // this time does not exist

        Instant instant = Instant.parse("2026-12-31T23:30:00Z");
        System.out.println(LocalDate.ofInstant(instant, ZoneOffset.UTC) + " " + LocalDate.ofInstant(instant, kolkata));
    }
}`,
      output: `01.07. 10:00 Berlin = 01.07. 13:30 Kolkata = 2026-07-01T08:00:00Z
29.03. 12:00 | 29.03. 13:00
hours between: 23
03:30
2026-12-31 2027-01-01`,
      runnable: true,
      steps: [
        '"One day later" means the same time of day, "24 hours later" does not necessarily.',
        'A time that does not exist is moved forward by the gap.',
        'The date depends on the zone. At the same moment, it is already the new year in India.',
      ],
    },
    {
      title: 'Deadlines, strict parsing and a replaceable clock',
      level: 'advanced',
      language: 'java',
      filename: 'Deadlines.java',
      code: `import java.time.*;
import java.time.format.*;
import java.util.*;

public class Deadlines {
    private static final DateTimeFormatter STRICT = DateTimeFormatter.ofPattern("dd.MM.uuuu").withResolverStyle(ResolverStyle.STRICT);

    static Optional<LocalDate> parse(String text) { try { return Optional.of(LocalDate.parse(text, STRICT)); } catch (DateTimeParseException e) { return Optional.empty(); } }

    static LocalDate plusWorkdays(LocalDate from, int days, Set<LocalDate> holidays) {
        LocalDate day = from;
        while (days > 0) {
            day = day.plusDays(1);
            if (day.getDayOfWeek().getValue() < 6 && !holidays.contains(day)) days--;
        }
        return day;
    }

    static class Coupon {
        private final Instant expires; private final Clock clock;
        Coupon(Duration validity, Clock clock) { this.clock = clock; this.expires = clock.instant().plus(validity); }
        boolean isValid() { return clock.instant().isBefore(expires); }
    }

    static class TestClock extends Clock {
        private Instant now = Instant.parse("2026-01-01T00:00:00Z");
        void advance(Duration d) { now = now.plus(d); }
        @Override public Instant instant() { return now; }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
    }

    public static void main(String[] args) {
        System.out.println(parse("28.02.2026") + " " + parse("31.02.2026"));
        System.out.println(LocalDate.parse("31.02.2026", DateTimeFormatter.ofPattern("dd.MM.yyyy")));       // silently corrected
        System.out.println(plusWorkdays(LocalDate.of(2026, 4, 30), 3, Set.of(LocalDate.of(2026, 5, 1))));

        TestClock clock = new TestClock();
        Coupon coupon = new Coupon(Duration.ofDays(30), clock);
        clock.advance(Duration.ofDays(30).minusSeconds(1));
        System.out.print(coupon.isValid());
        clock.advance(Duration.ofSeconds(1));
        System.out.println(" " + coupon.isValid());
        System.out.println(Duration.ofSeconds(3725).toHours() + "h" + Duration.ofSeconds(3725).toMinutesPart() + "m " + Duration.parse("PT1H30M").toMinutes());
        System.out.println(DateTimeFormatter.ofLocalizedDate(FormatStyle.LONG).withLocale(Locale.GERMANY).format(LocalDate.of(2026, 3, 1)));
    }
}`,
      output: `Optional[2026-02-28] Optional.empty
2026-02-28
2026-05-06
true false
1h2m 90
1. März 2026`,
      runnable: true,
      steps: [
        'The default setting changes 31 February to the last valid day. With `STRICT` and `uuuu`, it is rejected.',
        'From Thursday 30 April, 3 working days are Monday 4, Tuesday 5 and Wednesday 6 May, as 1 May is a holiday.',
        'With a clock of its own, the test needs neither waiting nor the real time. In production, pass `Clock.systemUTC()`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'LocalDate', note: 'Day without time and zone.' },
    { code: 'Instant', note: 'Point in time, for storage.' },
    { code: 'ZonedDateTime', note: 'With a time zone and daylight saving time rules.' },
    { code: 'Period / Duration', note: 'Span in days or in seconds.' },
  ],
  realWorld: [
    'Birthdays and deadlines as `LocalDate`.',
    'Time stamps as `Instant`, displayed in the user\'s zone.',
    'Future appointments as local time with a zone, since rules may change.',
  ],
  mistakes: [
    { mistake: 'Ignoring the result of `plusDays`.', fix: 'Immutable. Assign it.' },
    { mistake: '`LocalDateTime` for points in time.', fix: 'Without a zone ambiguous. Use `Instant`.' },
    { mistake: 'Pattern `YYYY` instead of `yyyy`.', fix: 'Week-based year, wrong at the turn of the year. Use `uuuu` or `yyyy`.' },
    { mistake: '`mm` and `MM` confused.', fix: 'Minutes and months.' },
  ],
  bestPractices: [
    'Store in UTC as `Instant`.',
    'State the zone by name and not "+01:00".',
    'Pass in a `Clock`.',
    'Use formatters as constants. They are thread-safe.',
    'Test the turn of the year, leap years and clock changes.',
  ],
  interview: [
    { level: 'beginner', question: 'Which classes does java.time offer for dates and times?', answer: '`LocalDate` for a day, `LocalTime` for a time, `LocalDateTime` for both without a zone, `ZonedDateTime` with a time zone and `Instant` for a point on the timeline. `Period` and `Duration` describe time spans.' },
    { level: 'beginner', question: 'What is the difference between Period and Duration?', answer: '`Period` measures in years, months and days and fits `LocalDate`. `Duration` measures in seconds and nanoseconds and fits times and instants. A period of one day can be 23 or 25 hours when the clocks change, a duration of 24 hours always has the same length.' },
    { level: 'intermediate', question: 'Why should java.util.Date no longer be used?', answer: 'It is changeable, its methods are confusing (month from 0, year from 1900), it actually represents a point in time but shows the local zone, and `SimpleDateFormat` is not thread-safe. `java.time` is immutable, clearly named and complete.' },
    { level: 'intermediate', question: 'How do you calculate someone\'s age?', answer: '`Period.between(birthday, LocalDate.now()).getYears()`. Dividing days by 365 would be wrong because of leap years. For tests, the current date should be passed in.' },
    { level: 'advanced', question: 'How do you store appointments so that they are still right after a change to time zone rules?', answer: 'Past events and time stamps are stored as `Instant`, since the moment is fixed. For future appointments, the agreement counts: "10:00 in Berlin on 1 July 2030". If I store only the instant, it shifts when the government abolishes the clock change. Therefore I store local date and time plus the name of the zone, and calculate the instant when needed, possibly additionally as an indexed column that is recalculated after an update of the time zone data. Days without a time, such as birthdays, are stored as `DATE` without a zone. The time zone data of the JDK, the operating system and the database must be kept up to date.' },
    { level: 'scenario', question: 'Customers in India report that invoices of 1 March are dated 28 February. Where do you look?', answer: 'The date is probably determined from an instant with the zone of the server, for example UTC or US. 1 March 02:00 in India is still 28 February 20:30 in UTC. Look for `LocalDate.now()` without a zone and conversions with `ZoneId.systemDefault()`. Determine which zone applies professionally: that of the customer or that of the company, which may be prescribed by tax law. State it explicitly: `LocalDate.now(clock.withZone(zone))`. Tests run with a fixed clock shortly before and after midnight in several zones. Correct the faulty invoices according to the rules of accounting. In the future, forbid `now()` without arguments with an ArchUnit rule.' },
    { level: 'production', question: 'A nightly job at 2:30 did not run on the last Sunday in March and ran twice in October. How do you solve this in general?', answer: 'In the zone with clock changes, the time 2:30 does not exist in March and occurs twice in October. Solutions: run the job in UTC, or choose a time outside 1 to 3 o\'clock. If the local time is prescribed, the scheduler must define the behaviour in both cases. Regardless of this, the job should be idempotent: it records for which business day it ran, and a second run has no effect, while a missed one is caught up. It processes "everything since the last successful run" and not "the last 24 hours", since the day has 23 or 25 hours. Monitoring raises an alarm if there is no success by a certain time. Test with a clock on both dates. Finally check the data of March and October for gaps and duplicates.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Age and deadlines', task: 'Calculate age, days until the next birthday and the last working day of the month.', expected: '29 February is handled.' },
    { level: 'intermediate', title: 'World clock', task: 'Output a meeting for four cities.', expected: 'The date changes correctly, and summer time is considered.' },
    { level: 'advanced', title: 'Booking', task: 'Write a check of whether two bookings overlap, with `Instant` and a replaceable clock.', expected: 'Directly adjoining bookings do not overlap.' },
  ],
  quiz: [
    { question: 'Which class is suitable for a birthday?', options: ['Instant', 'LocalDate', 'ZonedDateTime', 'Duration'], answer: 1, explanation: 'A day without time and zone.' },
    { question: 'What is LocalDate.of(2026, 1, 31).plusMonths(1)?', options: ['2026-03-03', 'An exception', '2026-02-28', '2026-02-31'], answer: 2, explanation: 'The last valid day is used.' },
    { question: 'How do you store a time stamp?', options: ['As text in local time', 'As LocalDateTime', 'As an Instant in UTC', 'As a Period'], answer: 2, explanation: 'It is displayed in the user\'s zone.' },
  ],
  diagrams: [],
};
