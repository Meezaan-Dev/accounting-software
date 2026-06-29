export async function downloadDocumentPdf(
    element: HTMLElement,
    filename: string
) {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
    ]);
    const canvas = await html2canvas(element, {
        backgroundColor: "#ffffff",
        logging: false,
        onclone: (clonedDocument) => {
            const root = clonedDocument.documentElement;
            const body = clonedDocument.body;
            const clonedElement = clonedDocument.getElementById(element.id);

            [
                ["--background", "#ffffff"],
                ["--foreground", "#141a17"],
                ["--card", "#ffffff"],
                ["--card-foreground", "#141a17"],
                ["--popover", "#ffffff"],
                ["--popover-foreground", "#141a17"],
                ["--muted", "#f3f4f6"],
                ["--muted-foreground", "#5f6762"],
                ["--border", "#d9ddda"],
                ["--input", "#d9ddda"],
            ].forEach(([name, value]) => root.style.setProperty(name, value));

            root.style.backgroundColor = "#ffffff";
            body.style.backgroundColor = "#ffffff";
            body.style.color = "#141a17";

            if (clonedElement) {
                clonedElement.style.boxShadow = "none";
            }
        },
        scale: 2,
        useCORS: true,
    });
    const pdf = new jsPDF({ format: "a4", orientation: "portrait", unit: "mm" });
    const pageWidth = 210;
    const pageHeight = 297;
    const pixelsPerPage = Math.floor((canvas.width * pageHeight) / pageWidth);
    const context = canvas.getContext("2d");
    const contentHeight = context
        ? findContentBottom(context, canvas.width, canvas.height)
        : canvas.height;
    let sourceY = 0;
    let pageIndex = 0;

    while (sourceY < contentHeight) {
        let cutY = Math.min(sourceY + pixelsPerPage, contentHeight);

        if (cutY < contentHeight && context) {
            const searchStart = Math.max(
                sourceY + Math.floor(pixelsPerPage * 0.72),
                cutY - 180
            );
            let bestY = cutY;
            let lowestInk = Number.POSITIVE_INFINITY;

            for (let y = searchStart; y < cutY; y += 2) {
                const row = context.getImageData(0, y, canvas.width, 1).data;
                let ink = 0;
                for (let x = 0; x < row.length; x += 16) {
                    if (row[x] < 238 || row[x + 1] < 238 || row[x + 2] < 238) {
                        ink++;
                    }
                }
                if (ink < lowestInk) {
                    lowestInk = ink;
                    bestY = y;
                }
            }
            cutY = bestY <= sourceY ? Math.min(sourceY + pixelsPerPage, contentHeight) : bestY;
        }

        const sliceHeight = cutY - sourceY;
        if (sliceHeight < 12) {
            break;
        }
        const pageCanvas = window.document.createElement("canvas");
        pageCanvas.width = canvas.width;
        pageCanvas.height = sliceHeight;
        pageCanvas
            .getContext("2d")
            ?.drawImage(
                canvas,
                0,
                sourceY,
                canvas.width,
                sliceHeight,
                0,
                0,
                canvas.width,
                sliceHeight
            );

        if (pageIndex > 0) pdf.addPage();
        pdf.addImage(
            pageCanvas.toDataURL("image/jpeg", 0.96),
            "JPEG",
            0,
            0,
            pageWidth,
            (sliceHeight * pageWidth) / canvas.width
        );
        sourceY = cutY;
        pageIndex++;
    }

    pdf.save(`${filename}.pdf`);
}

function findContentBottom(
    context: CanvasRenderingContext2D,
    width: number,
    height: number
) {
    for (let y = height - 1; y >= 0; y--) {
        const row = context.getImageData(0, y, width, 1).data;

        for (let x = 0; x < row.length; x += 16) {
            if (row[x] < 245 || row[x + 1] < 245 || row[x + 2] < 245) {
                return y + 2;
            }
        }
    }

    return height;
}
