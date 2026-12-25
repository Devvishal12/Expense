import 'package:flutter/material.dart';
import 'main.dart' show PopButton, hex, txt;

Widget colorDialog(String title, Color start) {
  var rgb = start;
  return StatefulBuilder(
    builder: (ctx, redraw) {
      final channels = [
        (rgb.r * 255).round(),
        (rgb.g * 255).round(),
        (rgb.b * 255).round(),
      ];
      return AlertDialog(
        title: Text(title),
        scrollable: true,
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: double.infinity,
              height: 56,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: rgb,
                borderRadius: BorderRadius.circular(12),
              ),
              child: txt(
                hex(rgb),
                16,
                rgb.computeLuminance() > .18 ? Colors.black : Colors.white,
                7,
              ),
            ),
            for (var i = 0; i < 3; i++)
              Row(
                children: [
                  Text(['R', 'G', 'B'][i]),
                  Expanded(
                    child: Slider(
                      min: 0,
                      max: 255,
                      divisions: 255,
                      label: channels[i].toString(),
                      value: channels[i].toDouble(),
                      onChanged: (v) {
                        channels[i] = v.round();
                        redraw(
                          () =>
                              rgb = Color.fromARGB(
                                255,
                                channels[0],
                                channels[1],
                                channels[2],
                              ),
                        );
                      },
                    ),
                  ),
                  Text(channels[i].toString()),
                ],
              ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          PopButton(
            onPressed: () => Navigator.pop(ctx, rgb),
            child: const Text('Apply'),
          ),
        ],
      );
    },
  );
}
