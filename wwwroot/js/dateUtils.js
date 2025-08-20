// dateUtils.js
function parseUtcToLocal(rawUtc) {
    if (!rawUtc || typeof rawUtc !== "string") {
        console.error("❌ Invalid input for parseUtcToLocal:", rawUtc);
        return null;
    }

    try {
        // Expected format: "MM/DD/YYYY hh:mm:ss AM/PM"
        const [datePart, timePart, meridian] = rawUtc.trim().split(/\s+/);

        if (!datePart || !timePart || !meridian) {
            throw new Error("Invalid UTC format");
        }

        const [month, day, year] = datePart.split("/").map(Number);
        let [hour, minute, second] = timePart.split(":").map(Number);

        // Adjust for AM/PM
        if (meridian.toUpperCase() === "PM" && hour < 12) hour += 12;
        if (meridian.toUpperCase() === "AM" && hour === 12) hour = 0;

        // Return as UTC Date object (which will auto-convert to local when formatted)
        return new Date(Date.UTC(year, month - 1, day, hour, minute, second));
    } catch (error) {
        console.error("❌ Failed to parse UTC date:", rawUtc, error);
        return null;
    }
}

function formatUtcToLocal(rawUtc) {
    const date = parseUtcToLocal(rawUtc);

    if (!date) {
        return {
            formattedDate: "Invalid Date",
            formattedTime: "Invalid Time"
        };
    }

    return {
        formattedDate: date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        }),
        formattedTime: date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        })
    };
}

window.dateUtils = { parseUtcToLocal, formatUtcToLocal };
