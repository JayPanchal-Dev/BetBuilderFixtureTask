$(document).ready(function () {
    const $container = $(".container[data-match-id]");
    const matchId = $container.data("match-id");

    let legsLoaded = false;
    let selectionsLoaded = false;

    //Global AJAX loader handling
    $(document).ajaxStart(function () {
        $("#loader").show();
    }).ajaxStop(function () {
        $("#loader").hide();
    });

    // -------- Fixture Header Loader --------
    function loadMatchHeader() {
        if (!matchId) {
            console.error("❌ MatchId is missing for header");
            return;
        }

        $.ajax({
            url: `/api/proxy/fixtures/by-id?matchId=${matchId}`,
            type: "GET",
            dataType: "json",
            success: function (fixture) {
                if (!fixture) {
                    $("#matchInfo").html(
                        `<p class="text-danger">Match details not found</p>`
                    );
                    return;
                }

                // Mark it as UTC and parse
                const rawKickoff = fixture.kickOffUtc;

                const localDateTime = dateUtils.formatUtcToLocal(rawKickoff);

                if (localDateTime) {
                    $("#matchDate").text(localDateTime.formattedDate);
                    $("#matchTime").text(localDateTime.formattedTime);
                    $("#team1").text(fixture.team1Name);
                    $("#team2").text(fixture.team2Name);
                    $("#league").text(fixture.leagueName);
                }
            },
            error: function (xhr, status, error) {
                console.error("Error fetching match header:", error);
                $("#matchInfo").html(
                    `<p class="text-danger">Error loading match details</p>`
                );
            }
        });
    }


    //Load Dropdown Helper
    function loadDropdown(url, dropdownId, valueField, textField, onLoaded) {
        $.ajax({
            url: url,
            type: "GET",
            dataType: "json",
            success: function (data) {
                const $dropdown = $("#" + dropdownId);
                $dropdown.empty();

                if (Array.isArray(data) && data.length > 0) {
                    $.each(data, function (_, item) {
                        $dropdown.append(
                            $("<option>", {
                                value: item[valueField] ?? "",
                                text: item[textField] ?? "N/A"
                            })
                        );
                    });

                    // Select first option by default
                    $dropdown.val($dropdown.find("option:first").val());
                } else {
                    $dropdown.append("<option>No data available</option>");
                }

                if (typeof onLoaded === "function") {
                    onLoaded();
                }
            },
            error: function (xhr, status, error) {
                console.error(`Error fetching ${url}:`, error);
                $("#" + dropdownId).html("<option>Error loading</option>");
            }
        });
    }

    //Load Stats Table
    function loadStatsTable() {

        if (!matchId) {
            console.error("❌ MatchId is missing");
            return;
        }

        const legs = $("#legsDropdown").val();
        const marketId = $("#selection").val();

        $.ajax({
            url: `/api/proxy/fixtures/getfixture?id=${matchId}&legs=${legs}&marketId=${marketId}`,
            type: "GET",
            dataType: "json",
            success: function (data) {
                const $tbody = $("#statsTableBody");
                $tbody.empty();

                if (data?.BetBuilderSelections?.length > 0) {
                    $.each(data.BetBuilderSelections, function (_, item) {
                        $tbody.append(`
                            <tr>
                                <td>${item.RTB}</td>
                                <td>${item.Market}</td>
                                <td>${item.Selection}</td>
                            </tr>
                        `);
                    });

                    $("#oddsValue").text(data.TotalOdds ?? "--");
                } else {
                    $tbody.append("<tr><td colspan='3'>No data available</td></tr>");
                }
            },
            error: function (xhr, status, error) {
                console.error("Error fetching stats table:", error);
                $("#statsTableBody").html("<tr><td colspan='3'>Error loading data</td></tr>");
            }
        });
    }

    //Check if both dropdowns loaded
    function checkAndLoadStats() {
        if (legsLoaded && selectionsLoaded) {
            loadStatsTable();
        }
    }

    // -------- Initial Loads --------
    loadMatchHeader();

    //Load Legs Dropdown
    loadDropdown("/api/proxy/fixtures/legs-selections", "legsDropdown", "selectionValue", "selectionId", function () {
        legsLoaded = true;
        checkAndLoadStats();
    });

    //Load Selections Dropdown
    loadDropdown("/api/proxy/fixtures/selections", "selection", "marketId", "marketName", function () {
        selectionsLoaded = true;
        checkAndLoadStats();
    });

    //Reload table on dropdown change
    $("#legsDropdown, #selection").on("change", function () {
        loadStatsTable();
    });

});
