import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'one-to-one',
  title: 'One-to-One',
  level: 'intermediate',
  minutes: 15,
  summary: 'Two records that belong together exactly: with a foreign key or a shared primary key, and why the lazy opposite direction often does not work.',

  definition: [
    'With `@OneToOne`, at most one record of one table belongs to one record of the other, for example a user and their profile.',
    'With a shared primary key (`@MapsId`), the dependent record takes over the id of the main record.',
  ],
  why: [
    'The separation is worthwhile if a part is rarely needed, is very large or has different access rights. Otherwise one table is simpler.',
  ],
  internals: [
    'With a foreign key, a unique constraint is needed, otherwise the database would permit several.',
    'On the inverse side (`mappedBy`), Hibernate cannot know without a query whether a partner exists. It therefore loads it even with `LAZY`.',
    'With `@MapsId`, the primary key is at the same time the foreign key. An additional column and an additional index are saved.',
  ],
  syntax: [
    {
      title: 'With a foreign key',
      level: 'beginner',
      language: 'java',
      code: `@OneToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "user_id", unique = true)
private User user;`,
    },
    {
      title: 'With a shared key',
      level: 'intermediate',
      language: 'java',
      code: `@Id private Long id;
@OneToOne(fetch = FetchType.LAZY, optional = false)
@MapsId
@JoinColumn(name = "user_id")
private User user;`,
    },
    {
      title: 'Loading without an opposite direction',
      level: 'advanced',
      language: 'java',
      code: `UserProfile profile = em.find(UserProfile.class, user.getId());   // the same id`,
    },
  ],
  examples: [
    {
      title: 'User and profile with a foreign key',
      level: 'beginner',
      language: 'java',
      filename: 'UserProfileFk.java',
      code: `import jakarta.persistence.*;

@Entity @Table(name = "users") class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String email;
    protected User() { }
    User(String email) { this.email = email; }
    Long getId() { return id; }
}
@Entity @Table(name = "profiles") class Profile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String displayName;
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", unique = true)
    private User user;
    protected Profile() { }
    Profile(User user, String displayName) { this.user = user; this.displayName = displayName; }
}
// em.persist(user); em.persist(new Profile(user, "Asha"));`,
      output: `Hibernate: insert into users (email) values (?)
Hibernate: insert into profiles (displayName,user_id) values (?,?)`,
      steps: [
        'The foreign key is in `profiles`. `unique = true` makes many-to-one into a real one-to-one.',
        'A second profile for the same user fails in the database.',
        'The user knows nothing of the profile. This keeps the class small.',
      ],
    },
    {
      title: 'Shared primary key',
      level: 'intermediate',
      language: 'java',
      filename: 'UserSettings.java',
      code: `import jakarta.persistence.*;

@Entity @Table(name = "user_settings") class UserSettings {
    @Id private Long id;                              // no @GeneratedValue

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId
    @JoinColumn(name = "user_id")
    private User user;

    private String language = "en";
    private boolean newsletter;

    protected UserSettings() { }
    UserSettings(User user) { this.user = user; }
    void subscribe() { newsletter = true; }
    boolean isNewsletter() { return newsletter; }
}
class SettingsDemo {
    static void run(EntityManager em, User managedUser) {
        em.persist(new UserSettings(managedUser));
        em.flush();
        em.clear();
        UserSettings settings = em.find(UserSettings.class, managedUser.getId());
        settings.subscribe();
        System.out.println("newsletter: " + settings.isNewsletter());
    }
}`,
      output: `create table user_settings (user_id bigint not null, language varchar(255), newsletter boolean not null, primary key (user_id))
newsletter: true`,
      steps: [
        '`user_id` is the primary key and foreign key at the same time. There can be only one entry per user, without an additional rule.',
        'With the id of the user, the settings can be loaded directly, also from the cache.',
        '`@MapsId` takes over the id from `user` when saving.',
      ],
    },
    {
      title: 'Why the opposite direction loads immediately',
      level: 'advanced',
      language: 'java',
      filename: 'LazyInverse.java',
      code: `import java.util.*;

public class LazyInverse {
    static int queries;
    static final Map<Long, String> PROFILES = Map.of(1L, "Asha");

    /** Owning side: the foreign key is in the row, so "null or proxy" can be decided without a query. */
    static String owningSide(Long foreignKey) { return foreignKey == null ? "null" : "proxy#" + foreignKey; }

    /** Inverse side: the row does not say whether a partner exists. Someone has to ask. */
    static String inverseSide(long userId) {
        queries++;
        return PROFILES.containsKey(userId) ? "profile " + PROFILES.get(userId) : "null";
    }

    public static void main(String[] args) {
        System.out.println(owningSide(1L) + ", " + owningSide(null) + ", queries " + queries);
        for (long userId = 1; userId <= 100; userId++) inverseSide(userId);
        System.out.println("100 users loaded, additional queries " + queries);
    }
}`,
      output: `proxy#1, null, queries 0
100 users loaded, additional queries 100`,
      runnable: true,
      steps: [
        'A proxy must never stand for something that does not exist, because the field would then not be `null`.',
        'On the inverse side, Hibernate therefore asks immediately. A list of 100 users causes 100 further queries.',
        'Solutions: leave out the inverse side, load with `join fetch`, or use bytecode enhancement.',
      ],
    },
  ],
  lineByLine: [
    { code: '@OneToOne(mappedBy = "user", fetch = LAZY)', note: '`LAZY` is only a hint here and is normally ignored on the inverse side.' },
  ],
  realWorld: [
    'Login data in one table and profile in another: the profile service does not need access to password hashes.',
  ],
  mistakes: [
    { mistake: 'Forgetting the unique constraint on the foreign key.', fix: 'Two records arise; loading the inverse side then fails with "more than one row".' },
    { mistake: 'Splitting a small table into two without a reason.', fix: 'Every access needs a join; use an embeddable.' },
  ],
  bestPractices: [
    'Use `@MapsId` and make the relationship unidirectional from the dependent side.',
    'Check whether an embeddable would be sufficient.',
  ],
  interview: [
    { level: 'beginner', question: 'When is a one-to-one relationship useful?', answer: 'If a part is rarely needed, large, optional or specially protected, for example settings, documents or login data. Otherwise, the columns belong in the same table.' },
    { level: 'beginner', question: 'In which table should the foreign key be?', answer: 'In the dependent one, i.e. the one that cannot exist without the other. The profile refers to the user, not the other way round.' },
    { level: 'intermediate', question: 'What does `@MapsId` do?', answer: 'The relationship provides the primary key. Both records have the same id, and the column is primary key and foreign key at the same time.' },
    { level: 'intermediate', question: 'Why does `LAZY` not work on the inverse side?', answer: 'The foreign key is in the other table. Hibernate cannot tell from its own row whether the field must be `null` or a proxy, and queries immediately.' },
    { level: 'advanced', question: 'How do you enforce in the database that exactly one profile exists for each user, not just at most one?', answer: '"At most one" is provided by the unique or primary key. "At least one" needs a deferrable foreign key in the opposite direction or a rule in the application that creates both in one transaction. Usually the latter is enough.' },
    { level: 'scenario', question: 'A user is to be deletable together with their settings. How do you solve this without an inverse side?', answer: 'With `ON DELETE CASCADE` on the foreign key, in Hibernate also with `@OnDelete`, or the service explicitly deletes the settings first. The choice should be visible in the migration.' },
    { level: 'production', question: 'The user list became slow after adding a profile to `User`. What do you see in the log, and how do you correct it?', answer: 'One additional query per user, caused by the inverse `@OneToOne`. I remove the inverse field, or load the list as a DTO with a join.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Person and passport', task: 'Map `Person` and `Passport` with `@MapsId`.', expected: 'The table `passport` has no own id column, and a second passport for the same person fails.' },
    { level: 'intermediate', title: 'Showing the additional queries', task: 'Build an inverse side and load 20 users with the SQL log switched on.', expected: 'You count 21 queries and reduce them to one.' },
    { level: 'advanced', title: 'Deciding', task: 'Assess for address, profile picture and password hash: same table, embeddable or one-to-one.', expected: 'Each decision takes size, frequency of access and protection into account.' },
  ],
  quiz: [
    { question: 'What guarantees "at most one profile per user" with a foreign key?', options: ['The annotation alone', 'A unique constraint', 'LAZY'], answer: 1, explanation: 'Only the database can guarantee it reliably.' },
    { question: 'What is special about `@MapsId`?', options: ['Both records share the same primary key', 'It creates a third table', 'It sorts the records'], answer: 0, explanation: 'An additional key column is therefore unnecessary.' },
    { question: 'Which side can be loaded lazily without problems?', options: ['The inverse one', 'Neither', 'The one with the foreign key'], answer: 2, explanation: 'There, the own row already shows whether there is a partner.' },
  ],
  diagrams: [],
};
