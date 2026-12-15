import './config/env.js';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDatabase } from './db/connect.js';
import { User } from './db/models/User.js';
import { Project } from './db/models/Project.js';
import { Post } from './db/models/Post.js';
import { Follow } from './db/models/Follow.js';

const demoPassword = 'buildloop-demo';
const profiles = [
  {
    displayName: 'Mira Sen',
    username: 'mirasen',
    email: 'mira@example.com',
    role: 'Full-stack developer · CSE student',
    bio: 'Building useful little tools and sharing the rough edges along the way.',
    skills: ['React', 'Node.js', 'MongoDB'],
    avatarColor: '#ad6148',
  },
  {
    displayName: 'Arjun Rao',
    username: 'arjunrao',
    email: 'arjun@example.com',
    role: 'Backend engineer · Open-source learner',
    bio: 'I like making complicated systems easier to understand.',
    skills: ['Python', 'FastAPI', 'PostgreSQL'],
    avatarColor: '#416c77',
  },
  {
    displayName: 'Leela Thomas',
    username: 'leelathomas',
    email: 'leela@example.com',
    role: 'Frontend developer · Design systems',
    bio: 'Making the web feel a little more thoughtful and accessible.',
    skills: ['TypeScript', 'CSS', 'Accessibility'],
    avatarColor: '#866a42',
  },
  {
    displayName: 'Samir Patel',
    username: 'samirbuilds',
    email: 'samir@example.com',
    role: 'Developer · Tools and automation',
    bio: 'Tiny experiments, shipped often. Currently learning Go.',
    skills: ['Go', 'Docker', 'Git'],
    avatarColor: '#6f648f',
  },
];

const projectSeeds = [
  {
    slug: 'campuskit-mirasen',
    title: 'CampusKit',
    tagline: 'The little toolkit for getting student projects moving.',
    description:
      'A shared home for study groups, project tasks, and the links that normally disappear into chat history.',
    technologies: ['React', 'Express', 'MongoDB'],
    status: 'Building',
    color: '#e5e9d7',
    owner: 'mirasen',
  },
  {
    slug: 'traceback-arjunrao',
    title: 'Traceback',
    tagline: 'A calmer way to keep track of bugs you have already solved.',
    description:
      'A searchable notebook for debugging notes, useful commands, and the small discoveries that save the next hour.',
    technologies: ['Python', 'FastAPI', 'PostgreSQL'],
    status: 'Building',
    color: '#dce7e8',
    owner: 'arjunrao',
  },
  {
    slug: 'contrast-check-leelathomas',
    title: 'Contrast Check',
    tagline: 'Accessible color checks without leaving your design flow.',
    description:
      'A tiny browser tool that compares foreground and background colors and explains the result in plain language.',
    technologies: ['JavaScript', 'CSS', 'Web APIs'],
    status: 'Shipped',
    color: '#ede3d4',
    owner: 'leelathomas',
  },
  {
    slug: 'commit-garden-samirbuilds',
    title: 'Commit Garden',
    tagline: 'Turn a messy week of commits into a useful project update.',
    description:
      'An experiment in grouping commits by project and drafting a readable weekly changelog.',
    technologies: ['Go', 'Git', 'SQLite'],
    status: 'Building',
    color: '#e5dded',
    owner: 'samirbuilds',
  },
];

const postSeeds = [
  {
    author: 'mirasen',
    project: 'campuskit-mirasen',
    kind: 'Progress',
    topics: ['react', 'student-projects'],
    body: 'Got the project workspace loading from Mongo today. The next awkward bit is deciding how tasks should behave when a teammate leaves the group.',
  },
  {
    author: 'arjunrao',
    project: 'traceback-arjunrao',
    kind: 'Progress',
    topics: ['python', 'devtools'],
    body: 'I replaced a pile of JSON files with a first FastAPI endpoint. The useful lesson: keep the note format boring so search stays easy.',
  },
  {
    author: 'leelathomas',
    project: 'contrast-check-leelathomas',
    kind: 'Launch',
    topics: ['accessibility', 'web'],
    body: 'Shipped the first version of Contrast Check to a few classmates. The feedback that helped most was “tell me what to fix, not only whether it passes.”',
  },
  {
    author: 'samirbuilds',
    project: 'commit-garden-samirbuilds',
    kind: 'Question',
    topics: ['git', 'productivity'],
    body: 'When you write weekly project updates, what context do you wish your commit history kept? I am testing a small summary tool.',
  },
  {
    author: 'mirasen',
    project: 'campuskit-mirasen',
    kind: 'Progress',
    topics: ['ux', 'learning-in-public'],
    body: 'Today I learned to sketch the empty state before building the happy path. It made the first-run experience much clearer.',
  },
  {
    author: 'arjunrao',
    project: 'traceback-arjunrao',
    kind: 'Progress',
    topics: ['learning-in-public'],
    body: 'Small refactor: the search result now shows the exact command that fixed the issue. Future me has officially been promoted to teammate.',
  },
];

try {
  await connectDatabase();
  const passwordHash = await bcrypt.hash(demoPassword, 12);
  const users = new Map();
  for (const profile of profiles) {
    const user = await User.findOneAndUpdate(
      { email: profile.email },
      { $set: { ...profile, passwordHash } },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
    );
    users.set(user.username, user);
  }

  const projects = new Map();
  for (const { owner, ...project } of projectSeeds) {
    const saved = await Project.findOneAndUpdate(
      { slug: project.slug },
      { $setOnInsert: { ...project, owner: users.get(owner)._id } },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
    );
    projects.set(saved.slug, saved);
  }

  const now = Date.now();
  for (let index = 0; index < postSeeds.length; index += 1) {
    const item = postSeeds[index];
    await Post.updateOne(
      { author: users.get(item.author)._id, body: item.body },
      {
        $setOnInsert: {
          ...item,
          author: users.get(item.author)._id,
          project: projects.get(item.project)._id,
          createdAt: new Date(now - index * 3600000),
          updatedAt: new Date(now - index * 3600000),
        },
      },
      { upsert: true, timestamps: false },
    );
  }

  for (const username of ['arjunrao', 'leelathomas', 'samirbuilds']) {
    await Follow.updateOne(
      { follower: users.get('mirasen')._id, following: users.get(username)._id },
      { $setOnInsert: { follower: users.get('mirasen')._id, following: users.get(username)._id } },
      { upsert: true },
    );
  }

  console.log('Seeded 4 developer profiles, 4 projects, and 6 build-log posts.');
  console.log(`Demo sign-in: ${profiles[0].email} / ${demoPassword}`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
