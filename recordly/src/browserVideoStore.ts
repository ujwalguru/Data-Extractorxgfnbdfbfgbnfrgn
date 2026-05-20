let _videoBlobUrl: string | null = null;
let _videoName: string = "demo";

export function setBrowserVideo(file: File): string {
	if (_videoBlobUrl) URL.revokeObjectURL(_videoBlobUrl);
	_videoBlobUrl = URL.createObjectURL(file);
	_videoName = file.name.replace(/\.[^.]+$/, "");
	return _videoBlobUrl;
}

export function getBrowserVideoUrl(): string | null {
	return _videoBlobUrl;
}

export function getBrowserVideoName(): string {
	return _videoName;
}

export function clearBrowserVideo(): void {
	if (_videoBlobUrl) {
		URL.revokeObjectURL(_videoBlobUrl);
		_videoBlobUrl = null;
	}
	_videoName = "demo";
}

export {};
