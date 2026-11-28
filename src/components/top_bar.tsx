interface TopBarProps {
  unlockedCount?: number
  totalCities?: number
}

function Top_bar({ unlockedCount, totalCities }: TopBarProps) {
  return (
    <div className="top_bar">
      {typeof unlockedCount === 'number' && typeof totalCities === 'number' && (
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          padding: '16px 24px 0',
          fontSize: '13px',
          fontWeight: 600,
          color: '#666',
          letterSpacing: '0.5px'
        }}>
          STAMPS: {unlockedCount} / {totalCities}
        </div>
      )}
    </div>
  )
}

export default Top_bar
