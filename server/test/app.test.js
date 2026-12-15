import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { User } from '../src/db/models/User.js';
import { Project } from '../src/db/models/Project.js';
import { Post } from '../src/db/models/Post.js';
import { Reaction } from '../src/db/models/Reaction.js';
import { Comment } from '../src/db/models/Comment.js';
import { Bookmark } from '../src/db/models/Bookmark.js';
import { Follow } from '../src/db/models/Follow.js';
import { Block } from '../src/db/models/Block.js';
import { Notification } from '../src/db/models/Notification.js';
import { Report } from '../src/db/models/Report.js';

const mongoUri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/buildloop_test';
if (!new URL(mongoUri).pathname.endsWith('_test'))
  throw new Error('Tests must use a MongoDB database whose name ends in _test.');
let account;
let token;

function binaryParser(response, callback) {
  const chunks = [];
  response.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
  response.on('end', () => callback(null, Buffer.concat(chunks)));
}

beforeAll(async () => {
  process.env.JWT_SECRET = 'buildloop-test-secret-at-least-24-characters';
  await mongoose.connect(mongoUri);
  await mongoose.connection.dropDatabase();
  account = await User.create({
    displayName: 'Test Builder',
    username: 'testbuilder',
    email: 'builder@example.com',
    passwordHash: await bcrypt.hash('a-secure-demo-password', 4),
    role: 'Developer',
  });
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: account.email, password: 'a-secure-demo-password' });
  token = login.body.token;
});

afterEach(async () => {
  await Promise.all([Post.deleteMany({}), Project.deleteMany({})]);
  await Promise.all([
    Reaction.deleteMany({}),
    Comment.deleteMany({}),
    Bookmark.deleteMany({}),
    Follow.deleteMany({}),
    Block.deleteMany({}),
    Notification.deleteMany({}),
    Report.deleteMany({}),
    User.deleteMany({ _id: { $ne: account._id } }),
  ]);
  await Promise.all([
    mongoose.connection.db.collection('projectFiles.files').deleteMany({}),
    mongoose.connection.db.collection('projectFiles.chunks').deleteMany({}),
    mongoose.connection.db.collection('avatars.files').deleteMany({}),
    mongoose.connection.db.collection('avatars.chunks').deleteMany({}),
  ]);
  account.avatarFileId = null;
  account.accountType = 'user';
  await account.save();
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Buildloop API', () => {
  it('rejects a build log from a visitor who is not signed in', async () => {
    const response = await request(app)
      .post('/api/posts')
      .send({ body: 'I shipped a first draft.' });
    expect(response.status).toBe(401);
    expect((await request(app).get('/api/projects')).status).toBe(401);
  });

  it('registers a new account and protects its profile response', async () => {
    const registration = await request(app).post('/api/auth/register').send({
      displayName: 'New Builder',
      username: 'newbuilder',
      email: 'newbuilder@example.com',
      password: 'a-longer-password',
    });
    expect(registration.status).toBe(201);
    expect(registration.body.token).toBeTruthy();
    expect(registration.body.user.username).toBe('newbuilder');
    expect(registration.body.user.email).toBeUndefined();
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registration.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.displayName).toBe('New Builder');
  });

  it('shows dashboard totals and restricts administration to database admins', async () => {
    const project = await Project.create({
      title: 'Dashboard Project',
      slug: 'dashboard-project-testbuilder',
      tagline: 'A test project.',
      description: 'Used to check dashboard totals.',
      technologies: ['Node.js'],
      owner: account._id,
    });
    await Post.create({ body: 'A dashboard build log.', author: account._id });
    const dashboard = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.stats.projects).toBe(1);
    expect(dashboard.body.stats.posts).toBe(1);
    expect(dashboard.body.projects[0].title).toBe(project.title);

    expect(
      (await request(app).get('/api/admin/overview').set('Authorization', `Bearer ${token}`))
        .status,
    ).toBe(403);
    account.accountType = 'admin';
    await account.save();
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: account.email, password: 'a-secure-demo-password' });
    expect(adminLogin.body.user.isAdmin).toBe(true);
    const overview = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    expect(overview.status).toBe(200);
    expect(overview.body.stats.projects).toBe(1);

    const member = await User.create({
      displayName: 'Moderated Member',
      username: `moderated${Date.now()}`,
      email: `moderated-${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('a-secure-demo-password', 4),
    });
    const memberToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: member.email, password: 'a-secure-demo-password' })
    ).body.token;
    const memberPost = await Post.create({ body: 'Post to moderate.', author: member._id });
    const adminAuth = { Authorization: `Bearer ${adminLogin.body.token}` };
    const suspension = await request(app)
      .patch(`/api/admin/users/${member._id}/suspension`)
      .set(adminAuth)
      .send({ suspended: true });
    expect(suspension.status).toBe(200);
    expect(
      (await request(app).get('/api/auth/me').set('Authorization', `Bearer ${memberToken}`)).status,
    ).toBe(403);
    const removal = await request(app).delete(`/api/admin/posts/${memberPost._id}`).set(adminAuth);
    expect(removal.status).toBe(200);
    expect(await Post.exists({ _id: memberPost._id })).toBeNull();
  });

  it('accepts a signed-in profile photo and serves it as image data', async () => {
    const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const upload = await request(app)
      .post('/api/auth/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', pngSignature, { filename: 'avatar.png', contentType: 'image/png' });
    expect(upload.status).toBe(200);
    expect(upload.body.user.avatarFileId).toBeTruthy();
    const image = await request(app)
      .get(upload.body.user.avatarUrl)
      .buffer(true)
      .parse(binaryParser);
    expect(image.status).toBe(200);
    expect(image.headers['content-type']).toBe('image/png');
    expect(Buffer.from(image.body).subarray(0, 8)).toEqual(pngSignature);
    const invalid = await request(app)
      .post('/api/auth/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', Buffer.from('not an image'), {
        filename: 'avatar.png',
        contentType: 'image/png',
      });
    expect(invalid.status).toBe(400);
  });

  it('supports reactions, comments, bookmarks, follow feeds, notifications, and blocks', async () => {
    const other = await User.create({
      displayName: 'Second Builder',
      username: `second${Date.now()}`,
      email: `second-${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('a-secure-demo-password', 4),
    });
    const otherLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: other.email, password: 'a-secure-demo-password' });
    const otherToken = otherLogin.body.token;
    const post = await Post.create({
      body: 'A test post for social actions.',
      author: account._id,
      kind: 'Question',
    });
    const postUrl = `/api/posts/${post._id}`;

    expect(
      (
        await request(app)
          .put(`${postUrl}/reaction`)
          .set('Authorization', `Bearer ${otherToken}`)
          .send({ kind: 'insightful' })
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .post(`${postUrl}/comments`)
          .set('Authorization', `Bearer ${otherToken}`)
          .send({ body: 'Helpful context.' })
      ).status,
    ).toBe(201);
    expect(
      (await request(app).put(`${postUrl}/bookmark`).set('Authorization', `Bearer ${otherToken}`))
        .status,
    ).toBe(200);
    const savedFeed = await request(app)
      .get('/api/posts?scope=bookmarks')
      .set('Authorization', `Bearer ${otherToken}`);
    expect(savedFeed.body.posts.map((item) => String(item._id))).toContain(String(post._id));
    const notifications = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${token}`);
    expect(notifications.body.notifications.map((item) => item.kind).sort()).toEqual([
      'comment',
      'reaction',
    ]);

    expect(
      (
        await request(app)
          .post(`/api/users/${account._id}/follow`)
          .set('Authorization', `Bearer ${otherToken}`)
      ).status,
    ).toBe(200);
    let followingFeed = await request(app)
      .get('/api/posts?scope=following')
      .set('Authorization', `Bearer ${otherToken}`);
    expect(followingFeed.body.posts.map((item) => String(item._id))).toContain(String(post._id));
    expect(
      (
        await request(app)
          .post(`/api/users/${account._id}/block`)
          .set('Authorization', `Bearer ${otherToken}`)
      ).status,
    ).toBe(200);
    expect(
      (await request(app).put(`${postUrl}/reaction`).set('Authorization', `Bearer ${otherToken}`))
        .status,
    ).toBe(404);
    followingFeed = await request(app)
      .get('/api/posts?scope=following')
      .set('Authorization', `Bearer ${otherToken}`);
    expect(followingFeed.body.posts).toHaveLength(0);

    const report = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ targetType: 'post', targetId: post._id, reason: 'Test report reason.' });
    expect(report.status).toBe(201);
  });

  it('creates a project for the signed-in account, not a spoofed owner', async () => {
    const other = await User.create({
      displayName: 'Other Builder',
      username: 'otherbuilder',
      email: 'other@example.com',
      passwordHash: 'unused-hash',
    });
    const response = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Study Sprint',
        tagline: 'A focused study timer.',
        description: 'A small app for planning short sessions.',
        technologies: ['React', 'Node.js'],
        owner: other._id,
      });
    expect(response.status).toBe(201);
    expect(response.body.project.owner.username).toBe(account.username);
    expect(response.body.project.owner.email).toBeUndefined();
  });

  it('allows profile, project, and post edits only for their owners', async () => {
    const other = await User.create({
      displayName: 'Other Builder',
      username: 'editother',
      email: 'editother@example.com',
      passwordHash: await bcrypt.hash('a-secure-demo-password', 4),
    });
    const otherToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: other.email, password: 'a-secure-demo-password' })
    ).body.token;
    const profile = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        displayName: 'Updated Builder',
        username: account.username,
        bio: 'Learning in public.',
        role: 'Student developer',
        skills: ['React'],
      });
    expect(profile.status).toBe(200);
    expect(profile.body.user.displayName).toBe('Updated Builder');
    expect(profile.body.user.email).toBeUndefined();

    const project = await Project.create({
      title: 'Owned Project',
      slug: 'owned-project-testbuilder',
      tagline: 'A useful tool.',
      description: 'Project details.',
      technologies: ['Node.js'],
      owner: account._id,
    });
    const post = await Post.create({ body: 'My first update.', author: account._id });
    const projectInput = {
      title: 'Updated Project',
      tagline: 'A better pitch.',
      description: 'Updated project details.',
      technologies: ['React'],
      status: 'Building',
    };
    expect(
      (
        await request(app)
          .patch(`/api/projects/${project._id}`)
          .set('Authorization', `Bearer ${otherToken}`)
          .send(projectInput)
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch(`/api/posts/${post._id}`)
          .set('Authorization', `Bearer ${otherToken}`)
          .send({ body: 'Spoofed edit.' })
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch(`/api/projects/${project._id}`)
          .set('Authorization', `Bearer ${token}`)
          .send(projectInput)
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .patch(`/api/posts/${post._id}`)
          .set('Authorization', `Bearer ${token}`)
          .send({ body: 'Edited by the owner.' })
      ).status,
    ).toBe(200);
  });

  it('links a post to a project and assigns the signed-in author', async () => {
    const project = await Project.create({
      title: 'Study Sprint',
      slug: 'study-sprint-testbuilder',
      tagline: 'A focused study timer.',
      description: 'A small app for planning short sessions.',
      technologies: ['React'],
      owner: account._id,
    });
    const other = await User.create({
      displayName: 'Other Builder',
      username: 'otherbuilder2',
      email: 'other2@example.com',
      passwordHash: 'unused-hash',
    });
    const response = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        body: 'The first working timer is up. Next I am adding pause and resume.',
        kind: 'Progress',
        topics: ['react'],
        projectId: project._id,
        author: other._id,
      });
    expect(response.status).toBe(201);
    expect(response.body.post.author.username).toBe(account.username);
    expect(response.body.post.author.email).toBeUndefined();
    expect(response.body.post.project.title).toBe(project.title);
  });

  it('rejects invalid project and post input', async () => {
    const projectResponse = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: ' ',
        tagline: 'A pitch',
        description: 'A description',
        technologies: ['React'],
      });
    const postResponse = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${token}`)
      .send({
        body: ' ',
        kind: 'Build everything',
        topics: ['ok'],
      });
    expect(projectResponse.status).toBe(400);
    expect(postResponse.status).toBe(400);
    expect(projectResponse.body.error).toBeTruthy();
    expect(postResponse.body.error).toBeTruthy();
  });

  it('requires a signed-in account to view paginated build logs', async () => {
    await Post.create({
      body: 'The first build is running.',
      kind: 'Progress',
      topics: ['learning-in-public'],
      author: account._id,
    });
    const guestResponse = await request(app).get('/api/posts?page=1');
    expect(guestResponse.status).toBe(401);
    const response = await request(app)
      .get('/api/posts?page=1')
      .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.posts).toHaveLength(1);
    expect(response.body.posts[0].author.username).toBe(account.username);
    expect(response.body.posts[0].author.email).toBeUndefined();
    expect(response.body.posts[0].author.passwordHash).toBeUndefined();
  });

  it('lets only the project owner upload arbitrary file types, then serves downloads as attachments', async () => {
    const project = await Project.create({
      title: 'File Share',
      slug: 'file-share-testbuilder',
      tagline: 'A project with files.',
      description: 'Try the starter data.',
      technologies: ['Node.js'],
      owner: account._id,
    });
    const upload = await request(app)
      .post(`/api/projects/${project._id}/files`)
      .set('Authorization', `Bearer ${token}`)
      .attach('files', Buffer.from('example content'), {
        filename: 'hello.customext',
        contentType: 'application/x-custom',
      });
    expect(upload.status).toBe(201);
    expect(upload.body.files[0].name).toBe('hello.customext');

    const file = upload.body.files[0];
    const download = await request(app)
      .get(`/api/projects/${project._id}/files/${file.id}/download`)
      .set('Authorization', `Bearer ${token}`);
    expect(download.status).toBe(200);
    expect(download.headers['content-disposition']).toContain('hello.customext');
    expect(download.headers['x-content-type-options']).toBe('nosniff');
    expect(download.body.toString()).toBe('example content');

    const zip = await request(app)
      .get(`/api/projects/${project._id}/download`)
      .set('Authorization', `Bearer ${token}`)
      .buffer(true)
      .parse(binaryParser);
    expect(zip.status).toBe(200);
    expect(zip.headers['content-type']).toContain('application/zip');
    expect(zip.body[0]).toBe(0x50);
    expect(zip.body[1]).toBe(0x4b);
  });

  it('does not reveal whether an email exists when sign-in fails', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: account.email, password: 'wrong-password' });
    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Email or password is incorrect.');
  });
});
