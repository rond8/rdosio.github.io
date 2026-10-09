(function () {
  "use strict";

  var SUPABASE_REST_URL = "https://byzdfbsgpycavidwidzr.supabase.co/rest/v1";
  var SUPABASE_PUBLISHABLE_KEY = "sb_publishable_dW6K3Pd1VKhzgEaph7wdSw_LZn9t9-Q";
  var form = document.getElementById("show-request-form");
  var status = document.getElementById("form-status");
  var submitButton = form.querySelector('button[type="submit"]');
  var buttonLabel = submitButton.querySelector(".button-label");
  var preferredDate = document.getElementById("preferred-date");

  var today = new Date();
  preferredDate.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  function setStatus(message, state) {
    status.textContent = message;
    status.dataset.state = state || "";
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;

    var values = new FormData(form);
    var audienceValue = values.get("expected_audience");
    var request = {
      full_name: values.get("full_name").trim(),
      email: values.get("email").trim(),
      phone: values.get("phone").trim() || null,
      region: values.get("region"),
      province: values.get("province").trim(),
      city: values.get("city").trim(),
      venue: values.get("venue").trim() || null,
      preferred_date: values.get("preferred_date") || null,
      expected_audience: audienceValue ? Number(audienceValue) : null,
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
      preferredDate.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      setStatus("Thanks! Your show request has been sent. We'll be in touch using the contact details you provided.", "success");
    } catch (error) {
      console.error("[WOW L show request]", error);
      setStatus("We couldn't send your request right now. Please try again later. If the problem continues, the Supabase setup may need to be completed.", "error");
    } finally {
      submitButton.disabled = false;
      buttonLabel.textContent = "Send show request";
    }
  });
})();
