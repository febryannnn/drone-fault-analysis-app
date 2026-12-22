// Generated from grouping_nodes/node_groups.csv (kelompok_sensor.py): 137 graph nodes -> 11 sensor groups.
// Group and subgroup names are translated to English for the UI.
export const GROUPS = ["Cross-sensor residuals", "Gyroscope", "Accelerometer", "Magnetometer", "Barometer", "GPS", "EKF innovations", "Position / velocity estimate", "Attitude estimate", "Actuators / ESC", "Battery"] as const;

// node name -> [group index in GROUPS, subgroup]
export const NODE_GROUP: Record<string, [number, string]> = {
"sensor_combined__accelerometer_m_s20": [
2,
"raw"
],
"sensor_combined__accelerometer_m_s21": [
2,
"raw"
],
"sensor_combined__accelerometer_m_s22": [
2,
"raw"
],
"sensor_combined__gyro_rad0": [
1,
"raw"
],
"sensor_combined__gyro_rad1": [
1,
"raw"
],
"sensor_combined__gyro_rad2": [
1,
"raw"
],
"vehicle_magnetometer__magnetometer_ga0": [
3,
"raw"
],
"vehicle_magnetometer__magnetometer_ga1": [
3,
"raw"
],
"vehicle_magnetometer__magnetometer_ga2": [
3,
"raw"
],
"vehicle_gps_position__alt": [
5,
"position"
],
"vehicle_gps_position__alt_ellipsoid": [
5,
"position"
],
"vehicle_gps_position__c_variance_rad": [
5,
"signal quality"
],
"vehicle_gps_position__cog_rad": [
5,
"velocity / course"
],
"vehicle_gps_position__eph": [
5,
"signal quality"
],
"vehicle_gps_position__epv": [
5,
"signal quality"
],
"vehicle_gps_position__hdop": [
5,
"signal quality"
],
"vehicle_gps_position__jamming_indicator": [
5,
"signal quality"
],
"vehicle_gps_position__lat": [
5,
"position"
],
"vehicle_gps_position__lon": [
5,
"position"
],
"vehicle_gps_position__noise_per_ms": [
5,
"signal quality"
],
"vehicle_gps_position__s_variance_m_s": [
5,
"signal quality"
],
"vehicle_gps_position__satellites_used": [
5,
"signal quality"
],
"vehicle_gps_position__vdop": [
5,
"signal quality"
],
"vehicle_gps_position__vel_d_m_s": [
5,
"velocity / course"
],
"vehicle_gps_position__vel_e_m_s": [
5,
"velocity / course"
],
"vehicle_gps_position__vel_m_s": [
5,
"velocity / course"
],
"vehicle_gps_position__vel_n_m_s": [
5,
"velocity / course"
],
"vehicle_global_position__alt": [
7,
"position"
],
"vehicle_global_position__alt_ellipsoid": [
7,
"position"
],
"vehicle_global_position__eph": [
7,
"accuracy"
],
"vehicle_global_position__epv": [
7,
"accuracy"
],
"vehicle_global_position__lat": [
7,
"position"
],
"vehicle_global_position__lon": [
7,
"position"
],
"vehicle_global_position__terrain_alt": [
7,
"position"
],
"actuator_outputs__output0": [
9,
"motor output"
],
"actuator_outputs__output1": [
9,
"motor output"
],
"actuator_outputs__output2": [
9,
"motor output"
],
"actuator_outputs__output3": [
9,
"motor output"
],
"actuator_outputs__output4": [
9,
"motor output"
],
"sensor_accel__x": [
2,
"raw"
],
"sensor_accel__y": [
2,
"raw"
],
"sensor_accel__z": [
2,
"raw"
],
"sensor_gyro__x": [
1,
"raw"
],
"sensor_gyro__y": [
1,
"raw"
],
"sensor_gyro__z": [
1,
"raw"
],
"sensor_baro__pressure": [
4,
""
],
"sensor_gps__alt": [
5,
"position"
],
"sensor_gps__automatic_gain_control": [
5,
"signal quality"
],
"sensor_gps__c_variance_rad": [
5,
"signal quality"
],
"sensor_gps__cog_rad": [
5,
"velocity / course"
],
"sensor_gps__hdop": [
5,
"signal quality"
],
"sensor_gps__jamming_indicator": [
5,
"signal quality"
],
"sensor_gps__lat": [
5,
"position"
],
"sensor_gps__lon": [
5,
"position"
],
"sensor_gps__noise_per_ms": [
5,
"signal quality"
],
"sensor_gps__s_variance_m_s": [
5,
"signal quality"
],
"sensor_gps__satellites_used": [
5,
"signal quality"
],
"sensor_gps__vdop": [
5,
"signal quality"
],
"sensor_gps__vel_d_m_s": [
5,
"velocity / course"
],
"sensor_gps__vel_e_m_s": [
5,
"velocity / course"
],
"sensor_gps__vel_m_s": [
5,
"velocity / course"
],
"sensor_gps__vel_n_m_s": [
5,
"velocity / course"
],
"battery_status__current_a": [
10,
""
],
"battery_status__current_filtered_a": [
10,
""
],
"battery_status__voltage_cell_v0": [
10,
""
],
"battery_status__voltage_v": [
10,
""
],
"vehicle_air_data__baro_alt_meter": [
4,
""
],
"vehicle_local_position__ax": [
7,
"acceleration"
],
"vehicle_local_position__ay": [
7,
"acceleration"
],
"vehicle_local_position__az": [
7,
"acceleration"
],
"vehicle_local_position__dist_bottom": [
7,
"position"
],
"vehicle_local_position__eph": [
7,
"accuracy"
],
"vehicle_local_position__epv": [
7,
"accuracy"
],
"vehicle_local_position__evh": [
7,
"accuracy"
],
"vehicle_local_position__evv": [
7,
"accuracy"
],
"vehicle_local_position__heading": [
7,
"heading"
],
"vehicle_local_position__vx": [
7,
"velocity"
],
"vehicle_local_position__vy": [
7,
"velocity"
],
"vehicle_local_position__vz": [
7,
"velocity"
],
"vehicle_local_position__z": [
7,
"position"
],
"vehicle_local_position__z_deriv": [
7,
"velocity"
],
"vehicle_attitude__q0": [
8,
""
],
"vehicle_attitude__q1": [
8,
""
],
"vehicle_attitude__q2": [
8,
""
],
"vehicle_attitude__q3": [
8,
""
],
"estimator_sensor_bias__accel_bias0": [
2,
"bias"
],
"estimator_sensor_bias__accel_bias1": [
2,
"bias"
],
"estimator_sensor_bias__accel_bias2": [
2,
"bias"
],
"estimator_sensor_bias__accel_bias_variance0": [
2,
"bias"
],
"estimator_sensor_bias__accel_bias_variance2": [
2,
"bias"
],
"estimator_sensor_bias__gyro_bias0": [
1,
"bias"
],
"estimator_sensor_bias__gyro_bias1": [
1,
"bias"
],
"estimator_sensor_bias__gyro_bias2": [
1,
"bias"
],
"estimator_sensor_bias__mag_bias0": [
3,
"bias"
],
"estimator_sensor_bias__mag_bias1": [
3,
"bias"
],
"estimator_sensor_bias__mag_bias2": [
3,
"bias"
],
"estimator_sensor_bias__mag_bias_variance0": [
3,
"bias"
],
"estimator_sensor_bias__mag_bias_variance1": [
3,
"bias"
],
"estimator_sensor_bias__mag_bias_variance2": [
3,
"bias"
],
"estimator_innovations__baro_vpos": [
6,
"baro"
],
"estimator_innovations__flow0": [
6,
"optical flow"
],
"estimator_innovations__flow1": [
6,
"optical flow"
],
"estimator_innovations__gps_hpos0": [
6,
"gps"
],
"estimator_innovations__gps_hpos1": [
6,
"gps"
],
"estimator_innovations__gps_hvel0": [
6,
"gps"
],
"estimator_innovations__gps_hvel1": [
6,
"gps"
],
"estimator_innovations__gps_vvel": [
6,
"gps"
],
"estimator_innovations__hagl": [
6,
"rangefinder / HAGL"
],
"estimator_innovations__heading": [
6,
"mag / heading"
],
"estimator_innovations__mag_field0": [
6,
"mag / heading"
],
"estimator_innovations__mag_field1": [
6,
"mag / heading"
],
"estimator_innovations__mag_field2": [
6,
"mag / heading"
],
"estimator_innovations__rng_vpos": [
6,
"rangefinder / HAGL"
],
"estimator_innovation_test_ratios__baro_vpos": [
6,
"baro"
],
"estimator_innovation_test_ratios__flow0": [
6,
"optical flow"
],
"estimator_innovation_test_ratios__gps_hpos0": [
6,
"gps"
],
"estimator_innovation_test_ratios__gps_hvel0": [
6,
"gps"
],
"estimator_innovation_test_ratios__gps_vvel": [
6,
"gps"
],
"estimator_innovation_test_ratios__hagl": [
6,
"rangefinder / HAGL"
],
"estimator_innovation_test_ratios__heading": [
6,
"mag / heading"
],
"estimator_innovation_test_ratios__mag_field0": [
6,
"mag / heading"
],
"estimator_innovation_test_ratios__rng_vpos": [
6,
"rangefinder / HAGL"
],
"hover_thrust_estimate__accel_innov": [
9,
"hover thrust estimate"
],
"hover_thrust_estimate__accel_innov_test_ratio": [
9,
"hover thrust estimate"
],
"hover_thrust_estimate__accel_innov_var": [
9,
"hover thrust estimate"
],
"hover_thrust_estimate__accel_noise_var": [
9,
"hover thrust estimate"
],
"hover_thrust_estimate__hover_thrust": [
9,
"hover thrust estimate"
],
"hover_thrust_estimate__hover_thrust_var": [
9,
"hover thrust estimate"
],
"derived__acc_norm": [
2,
"norm"
],
"derived__gyro_norm": [
1,
"norm"
],
"derived__mag_norm": [
3,
"norm"
],
"derived__res_baro_gps": [
0,
"baro"
],
"derived__res_baro_est": [
0,
"baro"
],
"derived__res_gpsvel_est": [
0,
"gps"
],
"derived__res_yaw_gyro_mag": [
0,
"mag / yaw"
],
"derived__res_course_mag_gps": [
0,
"gps"
],
"derived__res_acc_gps": [
0,
"gps"
]
};
