// A machine's files as Pi declares them, named here for the reason `pi.ts` gives. Pi binds an object only to a
// declaration of its own shape, so it is whole, though only `download` is used; `test/pi.test.ts` holds it against Pi's.

import {
	arr,
	bool,
	FolderPath,
	int,
	lit,
	MessageSchema,
	method,
	obj,
	oneOf,
	opt,
	PLACED_PATH_PATTERN,
	plugin,
	Server,
	str,
	TypedPath,
	union,
	WorkspaceId,
	whileFollowed,
} from "@earendil-works/pi-roam/v1";
import type { MachineId } from "@earendil-works/pi-roam/v1/environments";

const path = TypedPath;
const Name = str({ min: 1, max: 255, pattern: "^(?!\\.\\.?$)[^/\\\\\\x00]+$" });
const Size = int({ min: 0 });
const Entry = obj({
	name: str(),
	path: str(),
	kind: oneOf("file", "directory", "symlink"),
	size: Size,
	modified: Size,
});
const Kind = oneOf("file", "directory");
const Url = obj({ url: str() });

export const Files = plugin("pi.files").remote("files", {
	version: 1,
	params: { workspace: WorkspaceId, machine: str<MachineId>({ min: 1, max: 200 }) },
	hostAddress: () => Server(),
	admission: obj({ access: oneOf("use", "read") }),
	state: {
		home: whileFollowed(
			union([
				obj({ kind: lit("found"), home: FolderPath, scratch: TypedPath }),
				obj({ kind: lit("failed"), message: opt(MessageSchema), details: str() }),
			]),
		),
		access: whileFollowed(union([obj({ kind: lit("use") }), obj({ kind: lit("read"), folders: arr(str()) })])),
	},
	methods: {
		refresh: method(obj({})),
		folder: method(obj({ path }), FolderPath),
		makeFolder: method(obj({ path }), FolderPath),
		nearestFolder: method(obj({ path }), obj({ missing: arr(str()) })),
		info: method(obj({ path }), Entry),
		search: method(
			obj({ folder: path, query: str({ max: 200 }), only: opt(lit("folders")) }),
			obj({ files: arr(obj({ path: str(), kind: Kind, score: Size })), partial: bool() }),
		),
		complete: method(
			obj({ folder: path, prefix: str({ max: 255, pattern: "^[^/\\\\]*$" }) }),
			obj({
				folder: FolderPath,
				entries: arr(
					obj({
						name: str(),
						kind: Kind,
						placed: opt(str({ min: 1, max: 4096, pattern: PLACED_PATH_PATTERN })),
					}),
				),
				partial: bool(),
			}),
		),
		read: method(
			obj({ path }),
			union([obj({ kind: lit("text"), text: str(), size: Size }), obj({ kind: lit("download"), size: Size })]),
		),
		download: method(obj({ path, lasts: opt(oneOf("once", "hour", "day")) }), Url),
		page: method(obj({ path }), Url),
		upload: method(obj({ folder: path, name: Name }), Url),
		attach: method(obj({ name: Name }), obj({ url: str(), path })),
		entry: method(
			obj({ folder: path, name: Name }),
			union([obj({ kind: lit("absent") }), obj({ kind: lit("present"), entry: Entry })]),
		),
	},
});
