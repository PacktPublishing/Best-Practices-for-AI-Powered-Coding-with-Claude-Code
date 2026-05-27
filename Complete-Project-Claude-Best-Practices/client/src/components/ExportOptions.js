import React, { useState } from 'react';
import { slidesAPI } from '../services/api';

const ExportOptions = ({ slides, theme, metadata }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState(null);
  const [lastExport, setLastExport] = useState(null);

  const exportFormats = [
    {
      id: 'present',
      name: 'Present',
      description: 'Open in presentation mode',
      icon: '🎥',
      disabled: false,
      isPresentation: true
    },
    {
      id: 'pdf',
      name: 'PDF',
      description: 'Professional presentation format',
      icon: '📄',
      disabled: false
    },
    {
      id: 'html',
      name: 'HTML',
      description: 'Interactive web presentation',
      icon: '🌐',
      disabled: false
    },
    {
      id: 'markdown',
      name: 'Markdown',
      description: 'Source markdown file',
      icon: '📝',
      disabled: false
    },
    {
      id: 'json',
      name: 'JSON',
      description: 'Raw presentation data',
      icon: '📊',
      disabled: false
    }
  ];

  const handleExport = async (format) => {
    if (!slides || slides.length === 0) {
      setExportStatus({ type: 'error', message: 'No slides to export' });
      return;
    }

    // Handle presentation mode
    if (format === 'present') {
      const presentationData = {
        slides,
        theme,
        metadata
      };
      
      // Store data in sessionStorage for the presentation window
      sessionStorage.setItem('presentationData', JSON.stringify(presentationData));
      
      // Open presentation in new tab
      window.open('/presentation', '_blank');
      
      setExportStatus({ 
        type: 'success', 
        message: 'Presentation opened in new tab!'
      });
      return;
    }

    setIsExporting(true);
    setExportStatus(null);

    try {
      const response = await slidesAPI.exportSlides(slides, format, theme, metadata);
      
      if (response.success) {
        setExportStatus({ 
          type: 'success', 
          message: `${format.toUpperCase()} exported successfully!`
        });
        
        const serverBaseUrl = process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3001';
        setLastExport({
          format: format.toUpperCase(),
          filename: response.data.filename,
          size: response.data.formattedSize,
          downloadUrl: serverBaseUrl + response.data.downloadUrl,
          timestamp: new Date().toLocaleString()
        });

        // Auto-download the file
        const link = document.createElement('a');
        link.href = serverBaseUrl + response.data.downloadUrl;
        link.download = response.data.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        throw new Error(response.error || 'Export failed');
      }
    } catch (error) {
      console.error('Export error:', error);
      setExportStatus({ 
        type: 'error', 
        message: error.message || 'Export failed. Please try again.'
      });
    } finally {
      setIsExporting(false);
    }
  };

  const clearStatus = () => {
    setExportStatus(null);
  };

  return (
    <div className="card">
      <h2>📤 Export Options</h2>
      
      {slides.length === 0 && (
        <div style={{ 
          textAlign: 'center', 
          padding: '30px',
          color: '#666',
          fontSize: '16px'
        }}>
          <div style={{ fontSize: '36px', marginBottom: '15px' }}>📋</div>
          <p>Generate slides first to enable export options</p>
        </div>
      )}

      {slides.length > 0 && (
        <>
          <div style={{ 
            backgroundColor: '#f8f9fa',
            padding: '15px',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '14px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
              <span><strong>Slides:</strong> {slides.length}</span>
              <span><strong>Theme:</strong> {theme}</span>
            </div>
            {metadata?.generatedAt && (
              <div style={{ color: '#666', fontSize: '12px' }}>
                Generated: {new Date(metadata.generatedAt).toLocaleString()}
              </div>
            )}
          </div>

          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '15px',
            marginBottom: '20px'
          }}>
            {exportFormats.map((format) => (
              <button
                key={format.id}
                onClick={() => handleExport(format.id)}
                disabled={isExporting || format.disabled}
                className="btn"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '20px',
                  minHeight: '100px',
                  fontSize: '14px',
                  opacity: format.disabled ? 0.5 : 1,
                  background: isExporting ? '#6c757d' : undefined
                }}
              >
                <div style={{ fontSize: '24px' }}>{format.icon}</div>
                <div style={{ fontWeight: '600' }}>{format.name}</div>
                <div style={{ 
                  fontSize: '12px', 
                  textAlign: 'center',
                  opacity: 0.8,
                  lineHeight: '1.3'
                }}>
                  {format.description}
                </div>
              </button>
            ))}
          </div>

          {exportStatus && (
            <div 
              className={exportStatus.type === 'error' ? 'error-message' : 'success-message'}
              style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                marginBottom: '15px'
              }}
            >
              <span>{exportStatus.message}</span>
              <button
                onClick={clearStatus}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'inherit',
                  cursor: 'pointer',
                  fontSize: '16px',
                  padding: '0',
                  marginLeft: '10px'
                }}
              >
                ×
              </button>
            </div>
          )}

          {lastExport && (
            <div style={{
              backgroundColor: '#e7f3ff',
              border: '1px solid #b8daff',
              borderRadius: '8px',
              padding: '15px',
              fontSize: '14px'
            }}>
              <div style={{ fontWeight: '600', marginBottom: '8px', color: '#004085' }}>
                Last Export
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                <span><strong>Format:</strong> {lastExport.format}</span>
                <span><strong>Size:</strong> {lastExport.size}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontSize: '12px', color: '#666' }}>
                  {lastExport.timestamp}
                </span>
                <span style={{ fontSize: '12px', color: '#666' }}>
                  {lastExport.filename}
                </span>
              </div>
              <a
                href={lastExport.downloadUrl}
                download={lastExport.filename}
                className="btn btn-small btn-secondary"
                style={{ fontSize: '12px' }}
              >
                📥 Download Again
              </a>
            </div>
          )}

          {isExporting && (
            <div className="loading" style={{ marginTop: '20px' }}>
              <div className="spinner"></div>
              <span>Exporting presentation...</span>
            </div>
          )}
        </>
      )}

      <div style={{ 
        marginTop: '20px', 
        fontSize: '12px', 
        color: '#666',
        padding: '10px',
        backgroundColor: '#f8f9fa',
        borderRadius: '6px'
      }}>
        <p><strong>Export Notes:</strong></p>
        <ul style={{ marginLeft: '15px', marginTop: '5px' }}>
          <li>PDF exports are optimized for presentations</li>
          <li>HTML exports include interactive navigation</li>
          <li>Files are automatically downloaded when ready</li>
          <li>Exported files are temporarily stored and cleaned up automatically</li>
        </ul>
      </div>
    </div>
  );
};

export default ExportOptions;