import type { Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { folderController } from "../../controller/folder.controller.js";
import { AppError, HttpStatus } from "../../errors/appError.js";
import { folderService } from "../../service/folder.service.js";

vi.mock("../../service/folder.service.js", () => ({ folderService: {
  list: vi.fn(), create: vi.fn(), update: vi.fn(), manageReadings: vi.fn(),
  delete: vi.fn(), setReadingFolders: vi.fn(),
} }));

const userId = "00000000-0000-4000-8000-000000000001";
const folderId = "00000000-0000-4000-8000-000000000002";
const readingId = "00000000-0000-4000-8000-000000000003";
function makeRequest(body?: unknown, id = folderId): Request<{ id: string }> {
  return { body, params: { id } } as Request<{ id: string }>;
}
function makeResponse(): Response {
  return { locals: { userId }, status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() } as unknown as Response;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(folderService.create).mockResolvedValue({ id: folderId });
  vi.mocked(folderService.update).mockResolvedValue({ id: folderId });
  vi.mocked(folderService.manageReadings).mockResolvedValue({ id: folderId });
  vi.mocked(folderService.delete).mockResolvedValue({ id: folderId });
  vi.mocked(folderService.setReadingFolders).mockResolvedValue({ id: readingId });
});

describe("folderController", () => {
  it("should list folders using the authenticated account", async () => {
    vi.mocked(folderService.list).mockResolvedValue([]);
    const response = makeResponse();
    await folderController.list(makeRequest(), response, vi.fn());
    expect(folderService.list).toHaveBeenCalledExactlyOnceWith(userId);
    expect(response.json).toHaveBeenCalledWith([]);
  });

  it("should extract creation fields and return 201 without normalizing service input", async () => {
    const response = makeResponse();
    await folderController.create(makeRequest({ name: " Research ", color: "teal", readingIds: [readingId] }), response, vi.fn());
    expect(folderService.create).toHaveBeenCalledExactlyOnceWith(userId, " Research ", "teal", [readingId]);
    expect(response.status).toHaveBeenCalledWith(HttpStatus.CREATED);
    expect(response.json).toHaveBeenCalledWith({ id: folderId });
  });

  it("should supply defaults for optional creation fields", async () => {
    await folderController.create(makeRequest({ name: "Empty" }), makeResponse(), vi.fn());
    expect(folderService.create).toHaveBeenCalledExactlyOnceWith(userId, "Empty", undefined, []);
  });

  it.each(["harbor", "heather", "teal", "celadon"])("should accept the %s color", async (color) => {
    await folderController.create(makeRequest({ name: "Color", color }), makeResponse(), vi.fn());
    expect(folderService.create).toHaveBeenCalledWith(userId, "Color", color, []);
  });

  it.each([{ name: "Renamed" }, { color: "celadon" }])("should forward only the supplied update fields: %j", async (changes) => {
    const response = makeResponse();
    await folderController.update(makeRequest(changes), response, vi.fn());
    expect(folderService.update).toHaveBeenCalledExactlyOnceWith(userId, folderId, changes);
    expect(response.json).toHaveBeenCalledWith({ id: folderId });
  });

  it("should extract membership selections and the deletion target", async () => {
    await folderController.manageReadings(makeRequest({ readingIds: [readingId] }), makeResponse(), vi.fn());
    await folderController.setReadingFolders(makeRequest({ folderIds: [] }, readingId), makeResponse(), vi.fn());
    await folderController.remove(makeRequest(), makeResponse(), vi.fn());
    expect(folderService.manageReadings).toHaveBeenCalledExactlyOnceWith(userId, folderId, [readingId]);
    expect(folderService.setReadingFolders).toHaveBeenCalledExactlyOnceWith(userId, readingId, []);
    expect(folderService.delete).toHaveBeenCalledExactlyOnceWith(userId, folderId);
  });

  it.each([undefined, null, [], "text", 42, {}, { name: 42 }, { name: "Name", color: "invalid" },
    { name: "Name", readingIds: null }, { name: "Name", readingIds: [42] }, { name: "Name", userId: folderId },
  ])("should reject malformed creation input before calling the service: %j", async (body) => {
    const response = makeResponse();
    await expect(folderController.create(makeRequest(body), response, vi.fn())).rejects.toMatchObject({ statusCode: HttpStatus.BAD_REQUEST });
    expect(folderService.create).not.toHaveBeenCalled();
    expect(response.json).not.toHaveBeenCalled();
  });

  it.each([{ name: null }, { color: null }, { color: "invalid" }, { readingIds: [] }])("should reject malformed update fields: %j", async (body) => {
    await expect(folderController.update(makeRequest(body), makeResponse(), vi.fn())).rejects.toMatchObject({ statusCode: HttpStatus.BAD_REQUEST });
    expect(folderService.update).not.toHaveBeenCalled();
  });

  it.each([
    ["update", { name: "Name" }], ["manageReadings", { readingIds: [] }],
    ["remove", undefined], ["setReadingFolders", { folderIds: [] }],
  ] as const)("should reject an invalid target ID for %s", async (method, body) => {
    await expect(folderController[method](makeRequest(body, "invalid"), makeResponse(), vi.fn()))
      .rejects.toMatchObject({ statusCode: HttpStatus.BAD_REQUEST });
    for (const handler of Object.values(folderService)) expect(handler).not.toHaveBeenCalled();
  });

  it.each([
    ["manageReadings", {}], ["manageReadings", { readingIds: "invalid" }], ["manageReadings", { readingIds: ["invalid"] }],
    ["setReadingFolders", {}], ["setReadingFolders", { folderIds: null }], ["setReadingFolders", { folderIds: [42] }],
  ] as const)("should reject malformed membership input for %s: %j", async (method, body) => {
    await expect(folderController[method](makeRequest(body), makeResponse(), vi.fn())).rejects.toMatchObject({ statusCode: HttpStatus.BAD_REQUEST });
    expect(folderService.manageReadings).not.toHaveBeenCalled();
    expect(folderService.setReadingFolders).not.toHaveBeenCalled();
  });

  it("should propagate service failures without returning a success response", async () => {
    const error = new AppError(HttpStatus.CONFLICT, "Folder limit reached");
    vi.mocked(folderService.create).mockRejectedValue(error);
    const response = makeResponse();
    await expect(folderController.create(makeRequest({ name: "Name" }), response, vi.fn())).rejects.toBe(error);
    expect(response.json).not.toHaveBeenCalled();
  });
});
