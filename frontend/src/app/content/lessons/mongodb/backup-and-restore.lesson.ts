import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'backup-and-restore',
  title: 'Backup and Restore',
  level: 'advanced',
  minutes: 14,
  summary: 'Protecting MongoDB 8.0 data: logical backups with mongodump and mongorestore from MongoDB Database Tools 100.x, compressed archives, restoring into another database with namespace options, consistent dumps with --oplog, Atlas cloud backups and snapshots, point-in-time recovery, backup schedules, encryption and regularly tested restores.',

  definition: [
    'Backup and restore is the practice of copying database data to independent storage on a schedule and being able to rebuild the database from those copies, ideally to any chosen moment before a failure or mistake.',
  ],
  why: [
    'Replication does not protect against a bad deploy, a deleted collection or ransomware, because mistakes replicate instantly; only backups that are tested let you recover.',
  ],
  internals: [
    '`mongodump --uri="$MONGODB_URI" --archive=tuc.gz --gzip` writes BSON for every collection plus metadata (indexes, options); `mongorestore --uri=... --archive=tuc.gz --gzip --drop` restores it.',
    '`--nsFrom=\'tuc.*\' --nsTo=\'tuc_restore.*\'` restores into another database for safe inspection; `--oplog` (dump) and `--oplogReplay` (restore) capture writes during the dump for a consistent replica set snapshot; `--oplogLimit` stops replay at a timestamp.',
    'mongodump suits small and medium databases; it is not a full substitute for filesystem or cloud snapshots on large clusters, and it does not include users unless dumping the admin database.',
    'Atlas Cloud Backup takes scheduled snapshots; continuous cloud backup enables point-in-time recovery to a chosen minute within the restore window.',
    'Recovery objectives: RPO (how much data you can lose) and RTO (how long recovery may take) determine frequency; follow 3-2-1 (three copies, two media, one off-site), encrypt backups, and rehearse restores.',
  ],
  syntax: [
    {
      title: 'Dump and restore',
      level: 'beginner',
      language: 'text',
      code: `mongodump  --uri="$MONGODB_URI" --out=./backup-2026-07-01
mongodump  --uri="$MONGODB_URI" --archive=backup.gz --gzip
mongorestore --uri="$RESTORE_URI" ./backup-2026-07-01
mongorestore --uri="$RESTORE_URI" --archive=backup.gz --gzip --drop`,
    },
  ],
  examples: [
    {
      title: 'mongodump and mongorestore',
      level: 'beginner',
      language: 'bash',
      filename: 'backup.sh',
      code: `mongodump --uri="$MONGODB_URI" --archive=tuc-2026-12-22.gz --gzip
mongorestore --uri="$MONGODB_URI" --archive=tuc-2026-12-22.gz --gzip --nsFrom='tuc.*' --nsTo='tuc_restore.*'
mongosh "$MONGODB_URI" --quiet --eval "db.getSiblingDB('tuc_restore').payments.countDocuments()"`,
      output: `2026-12-22T10:00:01.112+0530	writing tuc.payments to archive 'tuc-2026-12-22.gz'
2026-12-22T10:00:01.180+0530	done dumping tuc.payments (6 documents)
2026-12-22T10:00:05.410+0530	6 document(s) restored successfully. 0 document(s) failed to restore.
6`,
      steps: [
        'The log lines are abbreviated; real output lists every collection, index and timestamp.',
        'Restoring into tuc_restore leaves the live tuc database untouched, so you can inspect or copy back only what you need.',
        'Counting documents after the restore is the simplest proof that the backup is usable.',
      ],
    },
    {
      title: 'Point-in-time recovery by oplog replay',
      level: 'intermediate',
      language: 'javascript',
      filename: 'pitr.js',
      code: `const snapshot = { taken: 100, docs: { s1: { paid: 5000 } } };
const oplog = [
  { ts: 101, op: 'u', id: 's1', set: { paid: 9000 } },
  { ts: 102, op: 'i', id: 's2', doc: { paid: 3000 } },
  { ts: 103, op: 'd', id: 's1' },
  { ts: 104, op: 'i', id: 's3', doc: { paid: 4000 } },
];
function restore(untilTs) {
  const docs = structuredClone(snapshot.docs);
  for (const e of oplog) {
    if (e.ts <= snapshot.taken || e.ts >= untilTs) continue;
    if (e.op === 'i') docs[e.id] = { ...e.doc };
    if (e.op === 'u') Object.assign(docs[e.id], e.set);
    if (e.op === 'd') delete docs[e.id];
  }
  return JSON.stringify(docs);
}
console.log('snapshot only:', JSON.stringify(snapshot.docs));
console.log('replay all:', restore(Infinity));
console.log('stop before ts 103:', restore(103));`,
      output: `snapshot only: {"s1":{"paid":5000}}
replay all: {"s2":{"paid":3000},"s3":{"paid":4000}}
stop before ts 103: {"s1":{"paid":9000},"s2":{"paid":3000}}`,
      runnable: true,
      steps: [
        'The entry at ts 103 is an accidental delete of s1; replaying everything reproduces the mistake.',
        'Stopping replay just before the bad operation restores s1 with its latest value, which is what `--oplogLimit` and Atlas point-in-time restore do.',
        'The trade-off is visible too: s3, inserted after the mistake, is not restored and must be re-entered or replayed selectively.',
      ],
    },
    {
      title: 'A scheduled, verified backup script',
      level: 'advanced',
      language: 'bash',
      filename: 'nightly-backup.sh',
      code: `#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
FILE="/backups/tuc-$STAMP.gz"
mongodump --uri="$MONGODB_URI" --archive="$FILE" --gzip --quiet
mongorestore --uri="$RESTORE_TEST_URI" --archive="$FILE" --gzip --drop --quiet --nsFrom='tuc.*' --nsTo='verify.*'
LIVE=$(mongosh "$MONGODB_URI" --quiet --eval "db.payments.estimatedDocumentCount()")
TEST=$(mongosh "$RESTORE_TEST_URI" --quiet --eval "db.getSiblingDB('verify').payments.estimatedDocumentCount()")
echo "live=$LIVE restored=$TEST"
[ "$LIVE" -eq "$TEST" ] || { echo "backup verification failed" >&2; exit 1; }
gpg --batch --yes --recipient backups@example.com --encrypt "$FILE" && rm "$FILE"
find /backups -name 'tuc-*.gz.gpg' -mtime +30 -delete
echo "stored $FILE.gpg"`,
      output: `live=6 restored=6
stored /backups/tuc-20261222T020000Z.gz.gpg`,
      steps: [
        'The output shows a run at 02:00 UTC with the six-document payments collection; the timestamp in the file name will differ.',
        'Each backup is restored into a separate test server and compared, so a corrupt or empty dump fails the job instead of going unnoticed; a write between the two counts can cause a false alarm on a busy database.',
        'The archive is encrypted before storage and copies older than 30 days are pruned; copying the file off-site, for example to object storage, completes 3-2-1.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Relying on replicas as backups', note: 'Deletes replicate instantly; keep real backups.' },
    { code: 'Never testing restores', note: 'Backups may be unusable; rehearse.' },
    { code: 'Storing unencrypted dumps on the app server', note: 'Data leak risk; encrypt and store off-site.' },
  ],
  realWorld: [
    'TUC\'s planned deployment guide documents Atlas continuous backup with a tested monthly restore into a separate cluster, plus mongodump before risky migrations of learner data.',
  ],
  mistakes: [
    { mistake: 'Running mongorestore without --drop or namespace options on live data.', fix: 'Restore to a separate namespace first.' },
    { mistake: 'Assuming mongodump includes users.', fix: 'Users live in the admin database.' },
  ],
  bestPractices: [
    'Test restores regularly.',
    'Store backups off-site and encrypted.',
    'Take a dump before risky migrations.',
  ],
  interview: [
    { level: 'beginner', question: 'Why is replication not a backup?', answer: 'Replicas copy every change immediately, including accidental deletes and corrupt writes, so they protect against server failure but not against human or application mistakes.' },
    { level: 'beginner', question: 'What do mongodump and mongorestore do?', answer: 'mongodump exports collections as BSON with index metadata to files or an archive, and mongorestore loads them back, optionally into different namespaces.' },
    { level: 'intermediate', question: 'What is point-in-time recovery?', answer: 'Restoring a database to a chosen moment by combining a snapshot with the oplog entries up to that time, for example just before an accidental delete.' },
    { level: 'intermediate', question: 'What are RPO and RTO?', answer: 'RPO is the maximum acceptable data loss measured in time and RTO is the maximum acceptable recovery duration; they determine backup frequency and restore tooling.' },
    { level: 'advanced', question: 'What does the 3-2-1 backup rule mean?', answer: 'Keep three copies of data on two different kinds of storage with at least one copy off-site, so a single failure or disaster cannot destroy every copy.' },
    { level: 'scenario', question: 'A developer dropped the payments collection at 14:05. How do you recover with minimal loss on Atlas?', answer: 'Use continuous backup point-in-time restore to 14:04 into a separate cluster, verify it, then copy the payments collection back to production.' },
    { level: 'production', question: 'Your nightly backups exist, but a restore drill fails. What process changes do you make?', answer: 'Automate restore verification after every backup, monitor job failures, document the runbook, and schedule regular full restore rehearsals measured against the RTO.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Dump', task: 'Back up and restore the tuc database into tuc_restore.', expected: 'Counts match.' },
    { level: 'intermediate', title: 'PITR', task: 'Extend the oplog replay demo to skip only the bad operation.', expected: 's3 restored too.' },
    { level: 'advanced', title: 'Policy', task: 'Write a backup policy with RPO, RTO, retention and encryption.', expected: 'Policy reviewed.' },
  ],
  quiz: [
    { question: 'Does replication protect against accidental deletes?', options: ['Yes', 'No', 'Only on Atlas'], answer: 1, explanation: 'Replication copies every write, including accidental deletes, to the secondaries, so only backups protect against them.' },
    { question: 'Which tool exports MongoDB data as BSON?', options: ['mongoimport', 'mongodump', 'mongostat'], answer: 1, explanation: 'mongodump writes BSON.' },
    { question: 'What enables restoring to a chosen minute?', options: ['Indexes', 'Point-in-time recovery', 'Sharding'], answer: 1, explanation: 'Point-in-time recovery combines a snapshot with the oplog to replay changes up to a chosen moment.' },
  ],
  diagrams: [],
};
