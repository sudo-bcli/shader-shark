window.silk = {
  title: "流光丝带",
  file: "silk.gdshader",
  code: `shader_type canvas_item;

uniform float speed : hint_range(0.0, 2.0) = 0.6;
uniform float amplitude : hint_range(0.0, 1.0) = 0.45;
uniform float glow : hint_range(0.0, 3.0) = 1.2;
uniform vec3 tint : source_color = vec3(0.64, 0.25, 1.0);

void fragment() {
    vec2 p = UV - 0.5;
    float t = TIME * speed;
    vec3 col = vec3(0.012, 0.016, 0.07);

    // 叠加三层起伏的光带
    for (int i = 0; i < 3; i++) {
        float k = float(i);
        float x = p.x * 5.8 + 0.8 * sin(t + k);
        float y = sin(x + k * 1.4 + 0.4 * t);
        y += 0.36 * sin(x * 1.8 - t + k);
        float d = p.y + amplitude * y * 0.45;
        float w = 0.14 + 0.09 * cos(x - k + t);
        float u = d / w;

        // 丝线、边缘高光与柔光
        float lines = pow(abs(cos(u * 34.0)), 8.0);
        float rim = exp(-55.0 * abs(d));
        float silk = exp(-abs(u)) * step(0.0, u);
        vec3 hue = mix(tint, vec3(0.0, 0.82, 1.0),
                       0.5 + 0.5 * sin(x + 2.3 * k - 1.0));
        col += hue * (rim + silk * (0.55 + 0.75 * lines));
    }
    COLOR = vec4(col * glow, 1.0);
}`
};
