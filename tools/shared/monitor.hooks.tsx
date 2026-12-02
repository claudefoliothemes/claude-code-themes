
  // The live row: CPU, then memory, then the graphics card, each only if the machine reports it.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    // A theme turned on in the middle of a session gets no session.start, so start here too.
    void watch($)
    const now = await read($, reading)
    if (e.props.hasSurvey || now === null) return next(e)

    const { Box, Text } = $.ui.resolve(e)
    const memory = now.memUsed !== null && now.memTotal !== null && now.memTotal > 0 ? Math.round((100 * now.memUsed) / now.memTotal) : null

    return (
      <Box flexWrap="wrap">
        {now.cpu !== null ? (
          <Box>
            <Text dimColor>CPU </Text>
            <Text color={tone(now.cpu, 60, 85)}>
              {chart(now.history)} {Math.round(now.cpu)}%
            </Text>
            {now.mhz !== null ? <Text dimColor> · {(now.mhz / 1000).toFixed(1)} GHz</Text> : null}
            {now.temp !== null ? <Text color={tone(now.temp, 70, 85)}> · {Math.round(now.temp)}°C</Text> : null}
            <Text>{'   '}</Text>
          </Box>
        ) : null}
        {memory !== null && now.memUsed !== null && now.memTotal !== null ? (
          <Box>
            <Text dimColor>MEM </Text>
            <Text color={tone(memory, 75, 90)}>{memory}%</Text>
            <Text dimColor>
              {' '}
              · {gigabytes(now.memUsed)} of {gigabytes(now.memTotal)} GB
            </Text>
            <Text>{'   '}</Text>
          </Box>
        ) : null}
        {now.gpu !== null ? (
          <Box>
            <Text dimColor>GPU </Text>
            <Text color={tone(now.gpu, 60, 85)}>{Math.round(now.gpu)}%</Text>
            {now.gpuTemp !== null ? <Text color={tone(now.gpuTemp, 70, 85)}> · {Math.round(now.gpuTemp)}°C</Text> : null}
            {now.vramUsed !== null && now.vramTotal !== null ? (
              <Text dimColor>
                {' '}
                · {gigabytes(now.vramUsed)} of {gigabytes(now.vramTotal)} GB
              </Text>
            ) : null}
          </Box>
        ) : null}
      </Box>
    )
  })
