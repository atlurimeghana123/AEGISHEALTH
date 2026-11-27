
from flask import Flask, request, jsonify
from flask_cors import CORS
from sklearn.ensemble import RandomForestRegressor
import numpy as np

app = Flask(__name__)
CORS(app)

# --------------------------------------------------
# DEMO DATA: Synthetic hospital resource observations
# --------------------------------------------------
# These are simulated examples, not real hospital data.
# They allow us to test the AI service before connecting
# it to the AegisHealth frontend.

X_TRAIN = np.array([
    [50, 10,  5, 1.0],
    [80, 15,  8, 1.1],
    [100, 20, 10, 1.2],
    [120, 25, 12, 1.3],
    [140, 28, 15, 1.4],
    [160, 32, 18, 1.5],
    [180, 36, 20, 1.7],
    [200, 40, 24, 1.9],
    [220, 45, 28, 2.1],
    [240, 50, 30, 2.3],
    [260, 55, 34, 2.5],
    [280, 60, 38, 2.7],
], dtype=float)

# Illustrative next-period bed demand for the synthetic examples.
Y_TRAIN = np.array([
    55, 85, 105, 125, 145, 165,
    185, 205, 225, 245, 265, 285
], dtype=float)

model = RandomForestRegressor(
    n_estimators=100,
    max_depth=8,
    random_state=42
)

model.fit(X_TRAIN, Y_TRAIN)


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "service": "AegisHealth AI Service",
        "status": "running",
        "mode": "synthetic demo data",
        "warning": (
            "Predictions are for software testing only. "
            "They are not validated for real hospital decisions."
        )
    })


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "success": True,
        "model_loaded": True,
        "model_type": "RandomForestRegressor",
        "data_type": "synthetic demo data"
    })


@app.route("/predict", methods=["POST"])
def predict():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Send a JSON object in the request body."
        }), 400

    required = [
        "generalBedsOccupied",
        "icuOccupied",
        "ventilatorsInUse",
        "surgeMultiplier"
    ]

    missing = [
        field for field in required
        if field not in data
    ]

    if missing:
        return jsonify({
            "success": False,
            "error": "Missing required fields.",
            "missingFields": missing
        }), 400

    try:
        values = [float(data[field]) for field in required]

        if not np.all(np.isfinite(values)):
            raise ValueError("Values must be finite numbers.")

        if any(value < 0 for value in values):
            raise ValueError("Values cannot be negative.")

        if values[3] <= 0:
            raise ValueError("surgeMultiplier must be greater than zero.")

    except (TypeError, ValueError, OverflowError) as error:
        return jsonify({
            "success": False,
            "error": str(error) or "Invalid input values."
        }), 400

    features = np.array([values], dtype=float)
    prediction = float(model.predict(features)[0])
    prediction = max(0.0, prediction)

    # This is an illustrative demo threshold, not a clinical rule.
    if prediction >= 220:
        risk = "HIGH"
    elif prediction >= 140:
        risk = "MODERATE"
    else:
        risk = "LOW"

    return jsonify({
        "success": True,
        "prediction": {
            "estimatedNextPeriodBedDemand": round(prediction, 2),
            "demoRiskLevel": risk
        },
        "model": "RandomForestRegressor",
        "dataType": "synthetic demo data",
        "productionReady": False,
        "warning": (
            "Demonstration output only. This model was trained "
            "on synthetic examples and must not guide real "
            "patient care or hospital resource decisions."
        )
    })


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )
