(function () {
  "use strict";

  var SUPABASE_REST_URL = "https://byzdfbsgpycavidwidzr.supabase.co/rest/v1";
  var SUPABASE_PUBLISHABLE_KEY = "sb_publishable_dW6K3Pd1VKhzgEaph7wdSw_LZn9t9-Q";
  var form = document.getElementById("show-request-form");
  var status = document.getElementById("form-status");
  var submitButton = form.querySelector('button[type="submit"]');
  var buttonLabel = submitButton.querySelector(".button-label");
  var performanceType = document.getElementById("performance-type");
  var bandMembersField = document.getElementById("band-members-field");
  var bandMembers = document.getElementById("band-members");

  function updateBandMembersField() {
    var isBand = /\bband\b/i.test(performanceType.value);
    bandMembersField.hidden = !isBand;
    bandMembers.disabled = !isBand;
    bandMembers.required = isBand;
    if (!isBand) bandMembers.value = "";
  }

  performanceType.addEventListener("input", updateBandMembersField);
  updateBandMembersField();

  function setStatus(message, state) {
    status.textContent = message;
    status.dataset.state = state || "";
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;

    var values = new FormData(form);
    var request = {
      artist_name: values.get("artist_name").trim(),
      performance_type: values.get("performance_type").trim(),
      band_member_count: values.get("band_member_count") ? Number(values.get("band_member_count")) : null,
      full_name: values.get("full_name").trim(),
      email: values.get("email").trim(),
      missing_sound_username: values.get("missing_sound_username").trim(),
      phone: values.get("phone").trim() || null,
      region: values.get("region"),
      province: values.get("province").trim(),
      city: values.get("city").trim(),
      message: values.get("message").trim(),
      sample_performance_url: values.get("sample_performance_url").trim() || null,
      has_missing_sound_account: values.get("has_missing_sound_account") === "on"
    };

    submitButton.disabled = true;
    buttonLabel.textContent = "Sending request...";
    setStatus("", "");

    try {
      var response = await fetch(SUPABASE_REST_URL + "/wow_l_show_requests", {
        method: "POST",
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        var detail = await response.text();
        throw new Error("Supabase returned " + response.status + (detail ? ": " + detail : ""));
      }

      form.reset();
      updateBandMembersField();
      setStatus("Thanks! Your artist request has been sent. We'll be in touch using the contact details you provided.", "success");
    } catch (error) {
      console.error("[WOW L show request]", error);
      setStatus("We couldn't send your artist request right now. Please try again later. If the problem continues, the Supabase setup may need to be completed.", "error");
    } finally {
      submitButton.disabled = false;
      buttonLabel.textContent = "Send artist request";
    }
  });
})();
