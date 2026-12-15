import { Router } from 'express';
import { createReadStream, promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import yazl from 'yazl';
import multer from 'multer';
import mongoose from 'mongoose';
import { GridFSBucket, ObjectId } from 'mongodb';
import { Project } from '../../db/models/Project.js';
import { Post } from '../../db/models/Post.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { writeRateLimit } from '../../middleware/rateLimits.js';
import { isOptionalWebUrl, isStringList } from '../../utils/validation.js';
import { getHiddenUserIds } from '../../utils/blockedUsers.js';

const router = Router();
const projectStatuses = ['Building', 'Shipped', 'On hold'];
const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_PROJECT_SIZE = 100 * 1024 * 1024;
const upload = multer({
  dest: path.join(tmpdir(), 'buildloop-uploads'),
  limits: { fileSize: MAX_FILE_SIZE, files: 10 },
});

function filesBucket() {
  return new GridFSBucket(mongoose.connection.db, { bucketName: 'projectFiles' });
}

function safeDownloadName(name) {
  return (
    path
      .basename(String(name || 'download'))
      .replace(/[\\/\u0000-\u001f\u007f]/g, '_')
      .replace(/^\.+$/, 'download')
      .slice(0, 180) || 'download'
  );
}

function setAttachment(res, name) {
  const safeName = safeDownloadName(name);
  const fallbackName = safeName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
  );
}

function listFile(file) {
  return {
    id: String(file._id),
    name: file.metadata?.originalName || file.filename,
    size: file.length,
    contentType: file.metadata?.contentType || 'application/octet-stream',
    uploadedAt: file.uploadDate,
  };
}

function findProjectFiles(projectId) {
  return filesBucket()
    .find({ 'metadata.projectId': String(projectId) })
    .toArray();
}

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Math.min(1000, Number.parseInt(req.query.page, 10) || 1));
    const pageSize = 12;
    const hiddenIds = await getHiddenUserIds(req.user._id);
    const visibleQuery = { owner: { $nin: hiddenIds } };
    const [projects, total] = await Promise.all([
      Project.find(visibleQuery)
        .sort({ updatedAt: -1, _id: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .populate('owner', 'displayName username avatarColor avatarFileId role skills')
        .lean(),
      Project.countDocuments(visibleQuery),
    ]);
    const publicProjects = projects.map((project) => ({
      ...project,
      id: project._id,
      owner: project.owner && { ...project.owner, id: project.owner._id },
    }));
    return res.json({ projects: publicProjects, page, hasMore: page * pageSize < total });
  } catch (error) {
    return next(error);
  }
});

router.get('/:projectId/files', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.projectId))
      return res.status(400).json({ error: 'Choose a valid project.' });
    const project = await Project.findById(req.params.projectId).select('_id');
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const files = (await findProjectFiles(project._id)).map(listFile);
    return res.json({ files, maxFileSize: MAX_FILE_SIZE, maxProjectSize: MAX_PROJECT_SIZE });
  } catch (error) {
    return next(error);
  }
});

router.post(
  '/:projectId/files',
  writeRateLimit,
  upload.array('files', 10),
  async (req, res, next) => {
    const stagedFiles = req.files || [];
    try {
      if (!mongoose.isValidObjectId(req.params.projectId))
        return res.status(400).json({ error: 'Choose a valid project.' });
      const project = await Project.findById(req.params.projectId);
      if (!project) return res.status(404).json({ error: 'Project not found.' });
      if (String(project.owner) !== String(req.user._id))
        return res.status(403).json({ error: 'Only the project owner can upload files.' });
      if (!stagedFiles.length) return res.status(400).json({ error: 'Choose at least one file.' });
      const existing = await findProjectFiles(project._id);
      const totalBytes =
        existing.reduce((sum, file) => sum + file.length, 0) +
        stagedFiles.reduce((sum, file) => sum + file.size, 0);
      if (totalBytes > MAX_PROJECT_SIZE)
        return res.status(413).json({ error: 'Project files can use up to 100 MB in total.' });

      const bucket = filesBucket();
      for (const file of stagedFiles) {
        await new Promise((resolve, reject) => {
          const stream = bucket.openUploadStream(randomUUID(), {
            metadata: {
              projectId: String(project._id),
              originalName: safeDownloadName(file.originalname),
              contentType: file.mimetype || 'application/octet-stream',
              uploadedBy: String(req.user._id),
            },
          });
          stream.once('finish', resolve);
          stream.once('error', reject);
          createReadStream(file.path).pipe(stream);
        });
      }
      return res.status(201).json({ files: (await findProjectFiles(project._id)).map(listFile) });
    } catch (error) {
      return next(error);
    } finally {
      await Promise.all(stagedFiles.map((file) => fs.unlink(file.path).catch(() => {})));
    }
  },
);

router.get('/:projectId/files/:fileId/download', async (req, res, next) => {
  try {
    if (
      !mongoose.isValidObjectId(req.params.projectId) ||
      !mongoose.isValidObjectId(req.params.fileId)
    )
      return res.status(400).json({ error: 'Choose a valid file.' });
    const project = await Project.findById(req.params.projectId).select('_id');
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const bucket = filesBucket();
    const [file] = await bucket
      .find({
        _id: new ObjectId(req.params.fileId),
        'metadata.projectId': String(project._id),
      })
      .toArray();
    if (!file) return res.status(404).json({ error: 'File not found.' });
    setAttachment(res, file.metadata?.originalName);
    res.set({
      'Content-Type': 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Content-Length': String(file.length),
    });
    const download = bucket.openDownloadStream(file._id);
    download.on('error', next);
    return download.pipe(res);
  } catch (error) {
    return next(error);
  }
});

router.get('/:projectId/download', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.projectId))
      return res.status(400).json({ error: 'Choose a valid project.' });
    const project = await Project.findById(req.params.projectId).select('title');
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const files = await findProjectFiles(project._id);
    if (!files.length)
      return res.status(404).json({ error: 'This project has no uploaded files yet.' });
    setAttachment(res, `${safeDownloadName(project.title).replace(/\s+/g, '-')}-files.zip`);
    res.type('application/zip');
    res.set('X-Content-Type-Options', 'nosniff');
    const archive = new yazl.ZipFile();
    archive.on('error', next);
    archive.outputStream.pipe(res);
    const names = new Set();
    for (const file of files) {
      const base = safeDownloadName(file.metadata?.originalName);
      let name = base;
      let suffix = 1;
      while (names.has(name)) name = `${path.parse(base).name}-${suffix++}${path.extname(base)}`;
      names.add(name);
      archive.addReadStreamLazy(name, { size: file.length }, (callback) =>
        callback(null, filesBucket().openDownloadStream(file._id)),
      );
    }
    return archive.end();
  } catch (error) {
    return next(error);
  }
});

router.patch('/:projectId', writeRateLimit, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.projectId))
      return res.status(400).json({ error: 'Choose a valid project.' });
    const project = await Project.findById(req.params.projectId);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    if (String(project.owner) !== String(req.user._id))
      return res.status(403).json({ error: 'You can only edit your own projects.' });
    const {
      title,
      tagline,
      description,
      technologies,
      status,
      repositoryUrl = '',
      demoUrl = '',
    } = req.body ?? {};
    if (![title, tagline, description].every((value) => typeof value === 'string'))
      return res.status(400).json({ error: 'Add a project name, short pitch, and description.' });
    if (title.trim().length < 2 || title.trim().length > 70)
      return res.status(400).json({ error: 'Project name must be 2–70 characters.' });
    if (!tagline.trim() || tagline.trim().length > 120)
      return res.status(400).json({ error: 'Project pitch must be 1–120 characters.' });
    if (!description.trim() || description.trim().length > 800)
      return res.status(400).json({ error: 'Description must be 1–800 characters.' });
    if (!isStringList(technologies, { minItems: 1, maxItems: 8, maxLength: 24 }))
      return res.status(400).json({ error: 'Add 1–8 technologies, each 1–24 characters.' });
    if (!projectStatuses.includes(status))
      return res.status(400).json({ error: 'Choose a valid project status.' });
    if (!isOptionalWebUrl(repositoryUrl) || !isOptionalWebUrl(demoUrl))
      return res.status(400).json({ error: 'Links must be valid http:// or https:// addresses.' });
    project.title = title.trim();
    project.tagline = tagline.trim();
    project.description = description.trim();
    project.technologies = technologies.map((item) => item.trim());
    project.status = status;
    project.repositoryUrl = repositoryUrl;
    project.demoUrl = demoUrl;
    await project.save();
    await project.populate('owner', 'displayName username avatarColor avatarFileId role skills');
    return res.json({ project: { ...project.toObject(), id: project._id } });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:projectId', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.projectId))
      return res.status(400).json({ error: 'Choose a valid project.' });
    const project = await Project.findById(req.params.projectId);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    if (String(project.owner) !== String(req.user._id))
      return res.status(403).json({ error: 'You can only delete your own projects.' });
    const files = await findProjectFiles(project._id);
    const bucket = filesBucket();
    await Promise.all(files.map((file) => bucket.delete(file._id)));
    await Promise.all([project.deleteOne(), Post.deleteMany({ project: project._id })]);
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.post('/', writeRateLimit, async (req, res, next) => {
  try {
    const {
      title,
      tagline,
      description,
      technologies,
      status = 'Building',
      repositoryUrl = '',
      demoUrl = '',
    } = req.body ?? {};
    if (![title, tagline, description].every((value) => typeof value === 'string')) {
      return res.status(400).json({ error: 'Add a project name, short pitch, and description.' });
    }
    if (title.trim().length < 2 || title.trim().length > 70)
      return res.status(400).json({ error: 'Project name must be 2–70 characters.' });
    if (!tagline.trim() || tagline.trim().length > 120)
      return res.status(400).json({ error: 'Project pitch must be 1–120 characters.' });
    if (!description.trim() || description.trim().length > 800)
      return res.status(400).json({ error: 'Description must be 1–800 characters.' });
    if (!isStringList(technologies, { minItems: 1, maxItems: 8, maxLength: 24 })) {
      return res.status(400).json({ error: 'Add 1–8 technologies, each 1–24 characters.' });
    }
    if (!projectStatuses.includes(status))
      return res.status(400).json({ error: 'Choose a valid project status.' });
    if (!isOptionalWebUrl(repositoryUrl) || !isOptionalWebUrl(demoUrl)) {
      return res.status(400).json({ error: 'Links must be valid http:// or https:// addresses.' });
    }

    const slugBase = title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const slug = `${slugBase}-${req.user.username}`.slice(0, 100);
    const project = await Project.create({
      title: title.trim(),
      slug,
      tagline: tagline.trim(),
      description: description.trim(),
      technologies: technologies.map((item) => item.trim()),
      status,
      repositoryUrl,
      demoUrl,
      owner: req.user._id,
    });
    await project.populate('owner', 'displayName username avatarColor avatarFileId role skills');
    return res.status(201).json({ project: { ...project.toObject(), id: project._id } });
  } catch (error) {
    return next(error);
  }
});

export default router;
