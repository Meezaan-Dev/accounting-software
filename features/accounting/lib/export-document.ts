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
        scale: 2,
        useCORS: true,
    });
    const pdf = new jsPDF({ format: "a4", orientation: "portrait", unit: "mm" });
    const pageWidth = 210;
    const pageHeight = 297;
    const pixelsPerPage = Math.floor((canvas.width * pageHeight) / pageWidth);
    const context = canvas.getContext("2d");
    let sourceY = 0;
    let pageIndex = 0;

    while (sourceY < canvas.height) {
        let cutY = Math.min(sourceY + pixelsPerPage, canvas.height);

        if (cutY < canvas.height && context) {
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
            cutY = bestY;
        }

        const sliceHeight = Math.max(1, cutY - sourceY);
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
