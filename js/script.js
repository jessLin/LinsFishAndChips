const ukFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", year: "numeric", month: "2-digit",
    day: "2-digit", weekday: "short", hour: "2-digit",
    minute: "2-digit", hourCycle: "h23"
});
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const fullDayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function getUKDateTime(date = new Date()) {
    const p = Object.fromEntries(ukFormatter.formatToParts(date).map(part => [part.type, part.value]));
    return { date: `${p.year}-${p.month}-${p.day}`, day: p.weekday,
        minutes: Number(p.hour) * 60 + Number(p.minute) };
}

function formatTime(minutes) {
    const hour = Math.floor(minutes / 60);
    return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour >= 12 ? "pm" : "am"}`;
}

function getOpeningStatus(date = new Date()) {
    const now = getUKDateTime(date);
    const special = specialHours[now.date];
    const sessions = special ? special.hours : openingHours[now.day];
    const notice = special ? special.message : "";
    for (const [index, [start, end]] of sessions.entries()) {
        if (now.minutes >= end) continue;

        const next = sessions[index + 1];
        if (now.minutes >= start) {
            const message = next
                ? `Closing at ${formatTime(end)}\nReopening today from ${formatTime(next[0])} to ${formatTime(next[1])}`
                : `Closing today at ${formatTime(end)}`;
            return { isOpen: true, title: "Open Now", message, notice };
        }

        const action = index === 0 ? "Opening" : "Reopening";
        let message = `${action} today from ${formatTime(start)} to ${formatTime(end)}`;
        if (next) message += `\nAlso open from ${formatTime(next[0])} to ${formatTime(next[1])}`;
        return { isOpen: false, title: "Currently Closed", message, notice };
    }
    // Advance calendar dates, not local clock hours, to handle UK daylight saving.
    const calendar = new Date(`${now.date}T00:00:00Z`);
    for (let offset = 1; offset <= 366; offset++) {
        calendar.setUTCDate(calendar.getUTCDate() + 1);
        const key = calendar.toISOString().slice(0, 10);
        const dayIndex = calendar.getUTCDay();
        const override = specialHours[key];
        const next = override ? override.hours : openingHours[weekdays[dayIndex]];
        if (next.length) {
            const label = offset === 1 ? "tomorrow" : offset < 7 ? fullDayNames[dayIndex] : `${calendar.getUTCDate()}/${calendar.getUTCMonth() + 1}/${calendar.getUTCFullYear()}`;
            return { isOpen: false, title: "Currently Closed", message: `Opening ${label} at ${formatTime(next[0][0])}`, notice };
        }
    }
    return { isOpen: false, title: "Currently Closed", message: "Please contact us for opening hours.", notice };
}

function updateOpeningStatus() {
    const status = getOpeningStatus();
    document.querySelectorAll(".opening-status").forEach(element => {
        element.classList.toggle("is-open", status.isOpen);
        element.classList.toggle("is-closed", !status.isOpen);
        const title = element.querySelector(".status-title");
        const message = element.querySelector(".status-message");
        const notice = element.querySelector(".holiday-notice");
        if (title) title.textContent = status.title;
        if (message) message.textContent = notice || !status.notice ? status.message : `${status.notice}. ${status.message}`;
        if (notice) {
            notice.textContent = status.notice;
            notice.hidden = !status.notice;
        }
    });
    const year = document.getElementById("year");
    if (year) year.textContent = getUKDateTime().date.slice(0, 4);
}

updateOpeningStatus();
setInterval(updateOpeningStatus, 15000);
