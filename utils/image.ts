export function convertImage() {
    const TAILLE = 300;
    const QUALITE_DEFAUT = 0.6;

    async function imageVersBase64Firestore(
        fichier: File,
        options: { format?: 'image/jpeg' | 'image/png' | 'image/webp'; qualite?: number; couleurFond?: string } = {}
    ): Promise<{ base64: string; mimeType: string }> {
        const { format = 'image/jpeg', qualite = QUALITE_DEFAUT, couleurFond = '#ffffff' } = options;

        const img = await chargerImage(fichier);

        const cote = Math.min(img.width, img.height);
        const offsetX = (img.width - cote) / 2;
        const offsetY = (img.height - cote) / 2;

        const canvas = document.createElement('canvas');
        canvas.width = TAILLE;
        canvas.height = TAILLE;
        const ctx = canvas.getContext('2d')!;

        ctx.fillStyle = couleurFond;
        ctx.fillRect(0, 0, TAILLE, TAILLE);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        ctx.drawImage(img, offsetX, offsetY, cote, cote, 0, 0, TAILLE, TAILLE);

        const dataUrl = canvas.toDataURL(format, qualite);
        const base64 = dataUrl.split(',')[1];

        return { base64, mimeType: format };
    }

    async function imageVersBase64FirestoreContain(
        fichier: File,
        options: { format?: 'image/jpeg' | 'image/png' | 'image/webp'; qualite?: number; couleurFond?: string } = {}
    ): Promise<{ base64: string; mimeType: string }> {
        const { format = 'image/jpeg', qualite = QUALITE_DEFAUT, couleurFond = '#ffffff' } = options;

        const img = await chargerImage(fichier);

        const canvas = document.createElement('canvas');
        canvas.width = TAILLE;
        canvas.height = TAILLE;
        const ctx = canvas.getContext('2d')!;

        ctx.fillStyle = couleurFond;
        ctx.fillRect(0, 0, TAILLE, TAILLE);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        const ratio = Math.min(TAILLE / img.width, TAILLE / img.height);
        const w = img.width * ratio;
        const h = img.height * ratio;
        const x = (TAILLE - w) / 2;
        const y = (TAILLE - h) / 2;

        ctx.drawImage(img, x, y, w, h);

        const dataUrl = canvas.toDataURL(format, qualite);
        const base64 = dataUrl.split(',')[1];

        return { base64, mimeType: format };
    }

    function reconstruireDataUrl(base64: string, mimeType: string): string {
        return `data:${mimeType};base64,${base64}`;
    }

    function base64VersBlob(base64: string, mimeType: string): Blob {
        const byteCharacters = atob(base64);
        const byteNumbers = new Uint8Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        return new Blob([byteNumbers], { type: mimeType });
    }

    function base64VersImage(base64: string, mimeType: string): HTMLImageElement {
        const img = new Image();
        img.src = reconstruireDataUrl(base64, mimeType);
        return img;
    }

    function base64VersUrl(base64: string, mimeType: string): string {
        return URL.createObjectURL(base64VersBlob(base64, mimeType));
    }

    function telechargerBase64(base64: string, mimeType: string, nomFichier: string): void {
        const link = document.createElement('a');
        link.href = reconstruireDataUrl(base64, mimeType);
        link.download = nomFichier;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    function estimerTailleKo(base64: string): number {
        return Math.round((base64.length * 3) / 4 / 1024);
    }

    function chargerImage(fichier: File): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(fichier);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(url);
                resolve(img);
            };
            img.onerror = (e) => {
                URL.revokeObjectURL(url);
                reject(e);
            };
            img.src = url;
        });
    }

    return {
        TAILLE,
        QUALITE_DEFAUT,
        imageVersBase64Firestore,
        imageVersBase64FirestoreContain,
        reconstruireDataUrl,
        base64VersBlob,
        base64VersImage,
        base64VersUrl,
        telechargerBase64,
        estimerTailleKo,
    };
}